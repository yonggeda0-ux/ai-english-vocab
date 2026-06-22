# AI 开发工具常见英语词汇

> 覆盖 Cursor / VS Code Copilot / HuggingFace / Google Colab / Ollama 等工具的界面高频词汇

## 代码补全与 AI 辅助编程
code completion | 代码补全 | AI-powered code completion suggests the next line as you type
inline suggestion | 内联建议 | Accept the inline suggestion with Tab
ghost text | 幽灵文本 | The ghost text shows what Copilot predicts you'll type next
accept / reject | 接受 / 拒绝 | Press Tab to accept the suggestion, or Esc to reject it
multi-line suggestion | 多行建议 | Cursor can generate multi-line suggestions for entire functions
chat context | 对话上下文 | Add the current file to the chat context for more accurate answers
agent mode | 代理模式 | In agent mode, the AI can read files and run terminal commands
diff view | 差异视图 | Review AI-generated changes in the diff view before applying
apply / discard | 应用 / 丢弃 | Apply the edit to your file, or discard it if unsatisfied
code review | 代码审查 | Use AI code review to catch bugs before committing

## 模型操作
model pull | 拉取模型 | Run ollama pull llama3 to download the model locally
model push | 推送模型 | Use huggingface-cli push to upload your trained model
model registry | 模型注册表 | HuggingFace Hub is the largest open model registry
pipeline | 流水线 | The pipeline() function bundles tokenizer, model, and inference steps
inference | 推理 | Optimize inference speed with quantization
tokenizer | 分词器 | The tokenizer converts raw text into input IDs
checkpoint | 检查点 | Load a pretrained checkpoint from the Hub
fine-tuning | 微调 | Fine-tune a base model on your custom dataset
quantization | 量化 | 4-bit quantization reduces model size for consumer GPUs
embedding | 嵌入向量 | Generate text embeddings for semantic search
context window | 上下文窗口 | The model's context window determines how much text it can process
hallucination | 幻觉 | Hallucination occurs when the model outputs incorrect facts confidently

## 部署与运行环境
runtime | 运行时 | Google Colab provides a free GPU runtime for experiments
restart runtime | 重启运行时 | Click restart runtime to clear memory and start fresh
accelerator | 加速器 | Change the accelerator type from None to GPU in Colab settings
cell | 代码单元格 | Press Shift+Enter to execute the current cell
notebook | 笔记本 | Export your notebook as a Python script before deployment
session | 会话 | Colab sessions expire after a period of inactivity
serve / deployment | 部署 | Use Ollama's built-in server to serve models via REST API
endpoint | 端点 | Call the inference endpoint with a POST request
environment variable | 环境变量 | Store your API key as an environment variable
dependency | 依赖项 | Install all dependencies from requirements.txt

## 调试与错误信息
traceback | 错误回溯 | Read the traceback from bottom to top to find the root cause
OOM (out of memory) | 内存不足 | Reduce batch size to avoid OOM errors
warning | 警告 | Ignore deprecation warnings if your code still runs correctly
fallback | 备用方案 | If API fails, use a local model as fallback
sanity check | 合理性检查 | Run a quick sanity check to verify the model outputs
logits | 对数概率 | Apply softmax to logits to convert them into probabilities
gradient | 梯度 | Gradients are zero during inference
assertion error | 断言错误 | An assertion error means a condition was false
timeout | 超时 | Increase the request timeout for long inferences
cache miss | 缓存未命中 | A cache miss means the result must be recomputed
