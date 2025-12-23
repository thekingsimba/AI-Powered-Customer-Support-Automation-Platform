# AWS Deployment Guide

Complete guide for deploying the AI Support Platform on AWS with production-grade infrastructure.

## 🏗️ Architecture Overview

```
Internet
    ↓
CloudFront (CDN) ──→ S3 (Angular Frontend)
    ↓
Route 53 (DNS)
    ↓
ALB (Load Balancer)
    ↓
ECS Fargate (Backend Containers)
    ├─→ RDS PostgreSQL
    ├─→ ElastiCache Redis
    ├─→ Secrets Manager
    └─→ CloudWatch Logs
```

## 📋 Prerequisites

- AWS Account with appropriate permissions
- AWS CLI installed and configured
- Docker installed locally
- Terraform (optional, for IaC)

## 🚀 Deployment Steps

### Step 1: Setup AWS Services

#### 1.1 Create VPC
```bash
# Create VPC
aws ec2 create-vpc --cidr-block 10.0.0.0/16 --tag-specifications 'ResourceType=vpc,Tags=[{Key=Name,Value=ai-support-vpc}]'

# Create Subnets
aws ec2 create-subnet --vpc-id vpc-xxx --cidr-block 10.0.1.0/24 --availability-zone us-east-1a
aws ec2 create-subnet --vpc-id vpc-xxx --cidr-block 10.0.2.0/24 --availability-zone us-east-1b
```

#### 1.2 Create RDS PostgreSQL
```bash
aws rds create-db-instance \
  --db-instance-identifier ai-support-db \
  --db-instance-class db.t3.medium \
  --engine postgres \
  --engine-version 15.4 \
  --allocated-storage 100 \
  --storage-type gp3 \
  --storage-encrypted \
  --master-username admin \
  --master-user-password <secure-password> \
  --vpc-security-group-ids sg-xxx \
  --db-subnet-group-name ai-support-subnet-group \
  --backup-retention-period 7 \
  --multi-az \
  --publicly-accessible false
```

#### 1.3 Create ElastiCache Redis
```bash
aws elasticache create-cache-cluster \
  --cache-cluster-id ai-support-redis \
  --cache-node-type cache.t3.medium \
  --engine redis \
  --engine-version 7.0 \
  --num-cache-nodes 1 \
  --cache-subnet-group-name ai-support-cache-subnet \
  --security-group-ids sg-xxx
```

#### 1.4 Store Secrets
```bash
aws secretsmanager create-secret \
  --name ai-support/prod/database \
  --secret-string '{
    "host":"ai-support-db.xxx.rds.amazonaws.com",
    "port":"5432",
    "database":"ai_support_platform",
    "username":"admin",
    "password":"<secure-password>"
  }'

aws secretsmanager create-secret \
  --name ai-support/prod/openai \
  --secret-string '{
    "apiKey":"sk-your-openai-key"
  }'

aws secretsmanager create-secret \
  --name ai-support/prod/pinecone \
  --secret-string '{
    "apiKey":"your-pinecone-key",
    "environment":"us-east-1-aws",
    "indexName":"support-knowledge-base"
  }'
```

### Step 2: Build and Push Docker Image

#### 2.1 Create ECR Repository
```bash
aws ecr create-repository \
  --repository-name ai-support-backend \
  --region us-east-1
```

#### 2.2 Build and Push Image
```bash
# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Build image
cd backend
docker build -t ai-support-backend .

# Tag image
docker tag ai-support-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/ai-support-backend:latest

# Push to ECR
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/ai-support-backend:latest
```

### Step 3: Create ECS Cluster and Service

#### 3.1 Create ECS Cluster
```bash
aws ecs create-cluster \
  --cluster-name ai-support-cluster \
  --capacity-providers FARGATE FARGATE_SPOT \
  --default-capacity-provider-strategy \
    capacityProvider=FARGATE,weight=1 \
    capacityProvider=FARGATE_SPOT,weight=4
```

#### 3.2 Create Task Definition

Create `task-definition.json`:
```json
{
  "family": "ai-support-backend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "executionRoleArn": "arn:aws:iam::xxx:role/ecsTaskExecutionRole",
  "taskRoleArn": "arn:aws:iam::xxx:role/aiSupportTaskRole",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "<account-id>.dkr.ecr.us-east-1.amazonaws.com/ai-support-backend:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        { "name": "NODE_ENV", "value": "production" },
        { "name": "PORT", "value": "3000" }
      ],
      "secrets": [
        {
          "name": "DB_HOST",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:xxx:secret:ai-support/prod/database:host::"
        },
        {
          "name": "DB_PASSWORD",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:xxx:secret:ai-support/prod/database:password::"
        },
        {
          "name": "OPENAI_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:xxx:secret:ai-support/prod/openai:apiKey::"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/ai-support-backend",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      },
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:3000/health || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 60
      }
    }
  ]
}
```

Register task definition:
```bash
aws ecs register-task-definition \
  --cli-input-json file://task-definition.json
```

#### 3.3 Create Application Load Balancer
```bash
aws elbv2 create-load-balancer \
  --name ai-support-alb \
  --subnets subnet-xxx subnet-yyy \
  --security-groups sg-xxx \
  --scheme internet-facing \
  --type application

aws elbv2 create-target-group \
  --name ai-support-tg \
  --protocol HTTP \
  --port 3000 \
  --vpc-id vpc-xxx \
  --target-type ip \
  --health-check-path /health \
  --health-check-interval-seconds 30

aws elbv2 create-listener \
  --load-balancer-arn arn:aws:elasticloadbalancing:... \
  --protocol HTTPS \
  --port 443 \
  --certificates CertificateArn=arn:aws:acm:... \
  --default-actions Type=forward,TargetGroupArn=arn:aws:elasticloadbalancing:...
```

#### 3.4 Create ECS Service
```bash
aws ecs create-service \
  --cluster ai-support-cluster \
  --service-name ai-support-backend-service \
  --task-definition ai-support-backend:1 \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx,subnet-yyy],securityGroups=[sg-xxx],assignPublicIp=ENABLED}" \
  --load-balancers targetGroupArn=arn:aws:elasticloadbalancing:...,containerName=backend,containerPort=3000
```

### Step 4: Setup Auto Scaling

```bash
# Register scalable target
aws application-autoscaling register-scalable-target \
  --service-namespace ecs \
  --scalable-dimension ecs:service:DesiredCount \
  --resource-id service/ai-support-cluster/ai-support-backend-service \
  --min-capacity 2 \
  --max-capacity 10

# Create scaling policy (CPU-based)
aws application-autoscaling put-scaling-policy \
  --policy-name ai-support-cpu-scaling \
  --service-namespace ecs \
  --scalable-dimension ecs:service:DesiredCount \
  --resource-id service/ai-support-cluster/ai-support-backend-service \
  --policy-type TargetTrackingScaling \
  --target-tracking-scaling-policy-configuration file://scaling-policy.json
```

scaling-policy.json:
```json
{
  "TargetValue": 70.0,
  "PredefinedMetricSpecification": {
    "PredefinedMetricType": "ECSServiceAverageCPUUtilization"
  },
  "ScaleInCooldown": 300,
  "ScaleOutCooldown": 60
}
```

### Step 5: Setup CloudWatch Monitoring

```bash
# Create log group
aws logs create-log-group \
  --log-group-name /ecs/ai-support-backend

# Create CloudWatch alarms
aws cloudwatch put-metric-alarm \
  --alarm-name ai-support-high-cpu \
  --alarm-description "CPU utilization exceeds 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/ECS \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --alarm-actions arn:aws:sns:us-east-1:xxx:alerts

aws cloudwatch put-metric-alarm \
  --alarm-name ai-support-high-memory \
  --alarm-description "Memory utilization exceeds 80%" \
  --metric-name MemoryUtilization \
  --namespace AWS/ECS \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --alarm-actions arn:aws:sns:us-east-1:xxx:alerts
```

### Step 6: Deploy Frontend to S3 + CloudFront

```bash
# Create S3 bucket
aws s3 mb s3://ai-support-frontend

# Enable static website hosting
aws s3 website s3://ai-support-frontend \
  --index-document index.html \
  --error-document index.html

# Upload frontend files
cd frontend
npm run build --prod
aws s3 sync dist/ s3://ai-support-frontend

# Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name ai-support-frontend.s3.amazonaws.com \
  --default-root-object index.html
```

## 🔐 Security Best Practices

1. **Secrets Management:**
   - Use AWS Secrets Manager for all sensitive data
   - Rotate secrets regularly
   - Never commit secrets to git

2. **Network Security:**
   - Deploy in private subnets
   - Use Security Groups for access control
   - Enable VPC Flow Logs

3. **IAM Roles:**
   - Follow principle of least privilege
   - Use task roles for ECS tasks
   - Enable MFA for admin access

4. **Encryption:**
   - Enable encryption at rest (RDS, S3, EBS)
   - Use SSL/TLS for data in transit
   - Enable CloudTrail for audit logs

5. **DDoS Protection:**
   - Use AWS Shield Standard (free)
   - Consider AWS WAF for additional protection
   - Enable rate limiting on ALB

## 📊 Monitoring & Logging

**CloudWatch Dashboards:**
- ECS service metrics
- RDS performance
- ElastiCache metrics
- ALB request metrics
- Custom application metrics

**X-Ray Tracing:**
Enable AWS X-Ray for distributed tracing:
```javascript
// Add to index.ts
import AWSXRay from 'aws-xray-sdk';
const app = express();
app.use(AWSXRay.express.openSegment('AI-Support-Backend'));
```

## 💰 Cost Optimization

1. **Use Fargate Spot** for non-critical workloads (up to 70% savings)
2. **Enable auto-scaling** to match demand
3. **Use RDS Reserved Instances** for predictable workloads
4. **Implement caching** with ElastiCache
5. **Use S3 Intelligent-Tiering** for frontend assets
6. **Monitor costs** with AWS Cost Explorer

**Estimated Monthly Cost (2-replica setup):**
- ECS Fargate (2 tasks): ~$45
- RDS db.t3.medium: ~$70
- ElastiCache cache.t3.medium: ~$40
- ALB: ~$20
- Data Transfer: ~$10
- **Total: ~$185/month**

## 🔄 CI/CD Pipeline

GitHub Actions workflow (`.github/workflows/deploy.yml`):
```yaml
name: Deploy to AWS

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v1
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Login to ECR
        run: |
          aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin ${{ secrets.ECR_REGISTRY }}
      
      - name: Build and push
        run: |
          docker build -t ai-support-backend backend/
          docker tag ai-support-backend:latest ${{ secrets.ECR_REGISTRY }}/ai-support-backend:latest
          docker push ${{ secrets.ECR_REGISTRY }}/ai-support-backend:latest
      
      - name: Update ECS service
        run: |
          aws ecs update-service \
            --cluster ai-support-cluster \
            --service ai-support-backend-service \
            --force-new-deployment
```

## 🆘 Troubleshooting

**Service won't start:**
- Check CloudWatch logs: `/ecs/ai-support-backend`
- Verify secrets are accessible
- Check security group rules

**High latency:**
- Check RDS performance metrics
- Verify ElastiCache is being used
- Enable X-Ray tracing

**Database connection errors:**
- Verify security group allows ECS → RDS
- Check RDS endpoint in secrets
- Ensure task role has Secrets Manager permissions

## 📚 Additional Resources

- [AWS ECS Best Practices](https://docs.aws.amazon.com/AmazonECS/latest/bestpracticesguide/intro.html)
- [RDS Performance Insights](https://aws.amazon.com/rds/performance-insights/)
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)

