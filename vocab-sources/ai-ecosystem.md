# AI 应用生态英语词汇

> 覆盖 API 与服务、基础设施、部署运维、行业实践、工程指标五大类

## API 与服务
API endpoint | API 端点 | Make a GET request to the /v1/completions endpoint to generate text
Rate limit | 速率限制 | We hit the rate limit after 100 requests per minute
API key | API 密钥 | Store your API key in an environment variable, never hardcode it
Webhook | Webhook 回调 | Configure a webhook for real-time notifications
SDK (Software Development Kit) | 软件开发工具包 | The Python SDK provides a high-level interface for the API
REST API | RESTful API | Most AI services expose a REST API over HTTPS

## 基础设施
Vector database | 向量数据库 | Pinecone is a popular vector database for semantic search
Cloud GPU | 云 GPU 实例 | We provisioned cloud GPU instances on AWS for fine-tuning
Edge computing | 边缘计算 | Edge computing reduces latency by processing data locally
Model registry | 模型注册表 | MLflow tracks versioned models across staging and production

## 部署运维
Deployment | 部署 | Automated deployment pushes new versions without downtime
A/B testing | A/B 对比测试 | We ran an A/B test comparing the old model against the new version
Rollback | 回滚 | The alert triggered an automatic rollback to the previous version
Canary release | 金丝雀发布 | The canary release routed 5% of traffic to the new model
CI/CD pipeline | CI/CD 流水线 | The CI/CD pipeline runs tests and deploys automatically

## 行业实践
Human-in-the-loop (HITL) | 人在回路中 | Human review catches toxic outputs before reaching users
Responsible AI | 负责任 AI | Responsible AI principles guide transparency and fairness
Bias | 偏见 | The training data contained bias causing stereotypical responses
Alignment | 对齐 | RLHF improves model alignment with human preferences
Guardrails | 安全护栏 | Output guardrails prevent the chatbot from generating harmful content

## 工程指标
Latency | 延迟 | P99 latency must stay under 500ms for the real-time API
Throughput | 吞吐量 | Throughput tripled after switching to batched GPU inference
Cost optimization | 成本优化 | Using a smaller model led to significant cost optimization
Scalability | 可扩展性 | The architecture ensures horizontal scalability as demand grows
Availability | 可用性 | The SLA guarantees 99.9% availability for the inference endpoint
