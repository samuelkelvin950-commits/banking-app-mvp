# Deployment Guide

## Prerequisites
- Docker & Docker Compose installed
- AWS/GCP/Azure account (for production)
- GitHub repository access
- Environment variables configured

## Local Deployment

```bash
docker-compose up -d
```

## Production Deployment

### AWS Deployment (ECS)

1. **Build and push Docker images**
```bash
docker build -t banking-backend:latest ./backend
docker tag banking-backend:latest YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/banking-backend:latest
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com
docker push YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/banking-backend:latest
```

2. **Deploy RDS PostgreSQL**
- Create RDS instance with multi-AZ
- Configure security groups
- Run migrations

3. **Deploy ECS Services**
- Create ECS cluster
- Deploy backend and frontend services
- Configure load balancer
- Set up auto-scaling

### GCP Deployment (Cloud Run)

```bash
gcloud builds submit --tag gcr.io/PROJECT_ID/banking-backend
gcloud run deploy banking-backend --image gcr.io/PROJECT_ID/banking-backend
```

### Azure Deployment (App Service)

```bash
az group create --name banking-rg --location eastus
az appservice plan create --name banking-plan --resource-group banking-rg --sku B1 --is-linux
az webapp create --resource-group banking-rg --plan banking-plan --name banking-app --runtime "NODE|18-lts"
```

## Security Checklist

- [ ] Enable HTTPS/TLS
- [ ] Configure Web Application Firewall (WAF)
- [ ] Set up DDoS protection
- [ ] Enable database encryption at rest
- [ ] Configure VPC and security groups
- [ ] Enable API rate limiting
- [ ] Set up monitoring and alerts
- [ ] Configure backup and disaster recovery
- [ ] Enable audit logging

## Monitoring

- CloudWatch (AWS)
- Cloud Monitoring (GCP)
- Application Insights (Azure)

## Scaling

- Auto-scaling groups for backend
- Database read replicas
- CDN for static assets
- Caching layer (Redis)
