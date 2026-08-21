// ============================================================
// Concept — built-in AI/ML concept database with canonical paper refs
// ============================================================
(function () {
  'use strict';

  // Canonical concept → papers. Keys are lowercase normalized.
  // Each entry: { name, papers: [{title, authors, year, arxiv_id}], aliases: [str] }
  // papers may be empty if no canonical paper exists (e.g., "LLM" is too broad).
  const DATA = {
    "transformer": {
      name: "Transformer",
      papers: [
        { title: "Attention Is All You Need", authors: "Vaswani et al.", year: 2017, arxiv_id: "1706.03762" }
      ],
      aliases: ["transformer", "transformers", "transformer architecture"]
    },
    "attention": {
      name: "Attention Mechanism",
      papers: [
        { title: "Neural Machine Translation by Jointly Learning to Align and Translate", authors: "Bahdanau et al.", year: 2014, arxiv_id: "1409.0473" },
        { title: "Attention Is All You Need", authors: "Vaswani et al.", year: 2017, arxiv_id: "1706.03762" }
      ],
      aliases: ["attention", "attention mechanism", "self-attention", "self attention"]
    },
    "fine-tuning": {
      name: "Fine-tuning",
      papers: [
        { title: "How transferable are features in deep neural networks?", authors: "Yosinski et al.", year: 2014, arxiv_id: "1411.1792" }
      ],
      aliases: ["fine-tuning", "fine tuning", "finetuning", "fine tune"]
    },
    "rlhf": {
      name: "RLHF (Reinforcement Learning from Human Feedback)",
      papers: [
        { title: "Deep Reinforcement Learning from Human Preferences", authors: "Christiano et al.", year: 2017, arxiv_id: "1706.03741" },
        { title: "Training language models to follow instructions with human feedback", authors: "Ouyang et al.", year: 2022, arxiv_id: "2203.02155" }
      ],
      aliases: ["rlhf"]
    },
    "prompt engineering": {
      name: "Prompt Engineering",
      papers: [
        { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", authors: "Wei et al.", year: 2022, arxiv_id: "2201.11903" }
      ],
      aliases: ["prompt engineering", "prompt"]
    },
    "embedding": {
      name: "Embeddings",
      papers: [
        { title: "Efficient Estimation of Word Representations in Vector Space", authors: "Mikolov et al.", year: 2013, arxiv_id: "1301.3781" }
      ],
      aliases: ["embedding", "embeddings", "word embedding", "word embeddings"]
    },
    "tokenization": {
      name: "Tokenization",
      papers: [
        { title: "Neural Machine Translation of Rare Words with Subword Units", authors: "Sennrich et al.", year: 2016, arxiv_id: "1508.07909" }
      ],
      aliases: ["tokenization", "tokenize", "tokenizer", "bpe", "sentencepiece"]
    },
    "rag": {
      name: "RAG (Retrieval-Augmented Generation)",
      papers: [
        { title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", authors: "Lewis et al.", year: 2020, arxiv_id: "2005.11401" }
      ],
      aliases: ["rag", "retrieval-augmented generation", "retrieval augmented generation"]
    },
    "diffusion model": {
      name: "Diffusion Model",
      papers: [
        { title: "Denoising Diffusion Probabilistic Models", authors: "Ho et al.", year: 2020, arxiv_id: "2006.11239" }
      ],
      aliases: ["diffusion model", "diffusion", "ddpm"]
    },
    "gan": {
      name: "GAN (Generative Adversarial Network)",
      papers: [
        { title: "Generative Adversarial Nets", authors: "Goodfellow et al.", year: 2014, arxiv_id: "1406.2661" }
      ],
      aliases: ["gan", "gans", "generative adversarial network", "generative adversarial networks"]
    },
    "vae": {
      name: "VAE (Variational Autoencoder)",
      papers: [
        { title: "Auto-Encoding Variational Bayes", authors: "Kingma & Welling", year: 2013, arxiv_id: "1312.6114" }
      ],
      aliases: ["vae", "variational autoencoder", "variational autoencoders"]
    },
    "cnn": {
      name: "CNN (Convolutional Neural Network)",
      papers: [
        { title: "Gradient-Based Learning Applied to Document Recognition", authors: "LeCun et al.", year: 1998 }
      ],
      aliases: ["cnn", "cnns", "convolutional neural network", "convolutional neural networks"]
    },
    "rnn": {
      name: "RNN (Recurrent Neural Network)",
      papers: [],
      aliases: ["rnn", "rnns", "recurrent neural network", "recurrent neural networks", "lstm", "gru"]
    },
    "dropout": {
      name: "Dropout",
      papers: [
        { title: "Dropout: A Simple Way to Prevent Neural Networks from Overfitting", authors: "Srivastava et al.", year: 2014, arxiv_id: "1207.0580" }
      ],
      aliases: ["dropout"]
    },
    "batch normalization": {
      name: "Batch Normalization",
      papers: [
        { title: "Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift", authors: "Ioffe & Szegedy", year: 2015, arxiv_id: "1502.03167" }
      ],
      aliases: ["batch normalization", "batch norm", "batchnorm"]
    },
    "sgd": {
      name: "SGD (Stochastic Gradient Descent)",
      papers: [],
      aliases: ["sgd", "stochastic gradient descent", "gradient descent"]
    },
    "backpropagation": {
      name: "Backpropagation",
      papers: [
        { title: "Learning representations by back-propagating errors", authors: "Rumelhart et al.", year: 1986 }
      ],
      aliases: ["backpropagation", "backprop", "back-propagation"]
    },
    "bert": {
      name: "BERT",
      papers: [
        { title: "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding", authors: "Devlin et al.", year: 2018, arxiv_id: "1810.04805" }
      ],
      aliases: ["bert"]
    },
    "gpt": {
      name: "GPT",
      papers: [
        { title: "Improving Language Understanding by Generative Pre-Training", authors: "Radford et al.", year: 2018 }
      ],
      aliases: ["gpt", "gpt-2", "gpt-3", "gpt-4"]
    },
    "llm": {
      name: "LLM (Large Language Model)",
      papers: [],
      aliases: ["llm", "llms", "large language model", "large language models"]
    },
    "chain-of-thought": {
      name: "Chain-of-Thought",
      papers: [
        { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", authors: "Wei et al.", year: 2022, arxiv_id: "2201.11903" }
      ],
      aliases: ["chain-of-thought", "chain of thought", "cot", "cot prompting"]
    },
    "self-supervised learning": {
      name: "Self-Supervised Learning",
      papers: [],
      aliases: ["self-supervised learning", "self supervised learning", "ssl"]
    },
    "multi-modal": {
      name: "Multi-modal Learning",
      papers: [],
      aliases: ["multi-modal", "multimodal", "multi modal"]
    },
    "lora": {
      name: "LoRA (Low-Rank Adaptation)",
      papers: [
        { title: "LoRA: Low-Rank Adaptation of Large Language Models", authors: "Hu et al.", year: 2021, arxiv_id: "2106.09685" }
      ],
      aliases: ["lora", "low-rank adaptation"]
    },
    "agent": {
      name: "AI Agent",
      papers: [
        { title: "ReAct: Synergizing Reasoning and Acting in Language Models", authors: "Yao et al.", year: 2022, arxiv_id: "2210.03629" }
      ],
      aliases: ["agent", "ai agent", "agents"]
    },
    "moe": {
      name: "MoE (Mixture of Experts)",
      papers: [
        { title: "Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer", authors: "Shazeer et al.", year: 2017, arxiv_id: "1701.06538" }
      ],
      aliases: ["moe", "mixture of experts", "mixture-of-experts", "sparsely-gated"]
    },
    "quantization": {
      name: "Quantization",
      papers: [
        { title: "Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference", authors: "Jacob et al.", year: 2018, arxiv_id: "1712.05877" }
      ],
      aliases: ["quantization", "quantize", "quantized", "int8", "int4", "fp8"]
    },
    "distillation": {
      name: "Knowledge Distillation",
      papers: [
        { title: "Distilling the Knowledge in a Neural Network", authors: "Hinton et al.", year: 2015, arxiv_id: "1503.02531" }
      ],
      aliases: ["distillation", "knowledge distillation", "distill", "teacher student"]
    },
    "pruning": {
      name: "Pruning",
      papers: [
        { title: "Optimal Brain Damage", authors: "LeCun et al.", year: 1990 }
      ],
      aliases: ["pruning", "prune", "weight pruning", "structured pruning", "unstructured pruning", "model pruning"]
    },
    "few-shot learning": {
      name: "Few-shot Learning",
      papers: [
        { title: "Language Models are Few-Shot Learners", authors: "Brown et al.", year: 2020, arxiv_id: "2005.14165" }
      ],
      aliases: ["few-shot", "few shot", "few-shot learning", "in-context learning", "icl", "fewshot"]
    },
    "zero-shot learning": {
      name: "Zero-shot Learning",
      papers: [
        { title: "Language Models are Few-Shot Learners", authors: "Brown et al.", year: 2020, arxiv_id: "2005.14165" }
      ],
      aliases: ["zero-shot", "zero shot", "zero-shot learning", "zeroshot"]
    },
    "bleu": {
      name: "BLEU Score",
      papers: [
        { title: "BLEU: a Method for Automatic Evaluation of Machine Translation", authors: "Papineni et al.", year: 2002 }
      ],
      aliases: ["bleu", "bleu score", "bleu-1", "bleu-4"]
    },
    "rouge": {
      name: "ROUGE Score",
      papers: [
        { title: "ROUGE: A Package for Automatic Evaluation of Summaries", authors: "Lin", year: 2004 }
      ],
      aliases: ["rouge", "rouge score", "rouge-l", "rouge-n"]
    },
    "encoder-decoder": {
      name: "Encoder-Decoder",
      papers: [
        { title: "Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation", authors: "Cho et al.", year: 2014, arxiv_id: "1406.1078" }
      ],
      aliases: ["encoder-decoder", "encoder decoder", "seq2seq", "sequence-to-sequence", "seq2seq model"]
    },
    "hallucination": {
      name: "Hallucination",
      papers: [
        { title: "On Faithfulness and Factuality in Neural Summarization", authors: "Maynez et al.", year: 2020, arxiv_id: "2005.02343" }
      ],
      aliases: ["hallucination", "hallucinate", "hallucinations", "model hallucination"]
    },
    "whisper": {
      name: "Whisper",
      papers: [
        { title: "Robust Speech Recognition via Large-Scale Weak Supervision", authors: "Radford et al.", year: 2022, arxiv_id: "2212.04356" }
      ],
      aliases: ["whisper", "openai whisper"]
    },
    "stable diffusion": {
      name: "Stable Diffusion",
      papers: [
        { title: "High-Resolution Image Synthesis with Latent Diffusion Models", authors: "Rombach et al.", year: 2022, arxiv_id: "2112.10752" }
      ],
      aliases: ["stable diffusion", "latent diffusion", "sd"]
    },
    "supervised learning": {
      name: "Supervised Learning",
      papers: [],
      aliases: ["supervised learning", "supervised"]
    },
    "unsupervised learning": {
      name: "Unsupervised Learning",
      papers: [],
      aliases: ["unsupervised learning", "unsupervised"]
    },
    "early stopping": {
      name: "Early Stopping",
      papers: [
        { title: "Early Stopping - But When?", authors: "Prechelt", year: 1998 }
      ],
      aliases: ["early stopping", "early-stopping"]
    },
    "transfer learning": {
      name: "Transfer Learning",
      papers: [
        { title: "A Survey on Transfer Learning", authors: "Pan and Yang", year: 2010 }
      ],
      aliases: ["transfer learning"]
    },
    "data augmentation": {
      name: "Data Augmentation",
      papers: [],
      aliases: ["data augmentation", "augmentation", "image augmentation"]
    },
    "layer normalization": {
      name: "Layer Normalization",
      papers: [
        { title: "Layer Normalization", authors: "Ba et al.", year: 2016, arxiv_id: "1607.06450" }
      ],
      aliases: ["layer normalization", "layer norm", "layernorm"]
    },
    "accuracy": {
      name: "Accuracy",
      papers: [],
      aliases: ["accuracy", "accuracy score"]
    },
    "precision": {
      name: "Precision",
      papers: [],
      aliases: ["precision", "precision score"]
    },
    "recall": {
      name: "Recall",
      papers: [],
      aliases: ["recall", "recall score"]
    },
    "f1 score": {
      name: "F1 Score",
      papers: [],
      aliases: ["f1", "f1 score", "f-score", "f measure"]
    },
    "perplexity": {
      name: "Perplexity",
      papers: [],
      aliases: ["perplexity", "ppl"]
    },
    "auc-roc": {
      name: "AUC-ROC",
      papers: [
        { title: "An Introduction to ROC Analysis", authors: "Fawcett", year: 2006 }
      ],
      aliases: ["auc", "auc-roc", "roc", "roc curve", "roc auc"]
    },
    "inference": {
      name: "Inference",
      papers: [],
      aliases: ["inference", "model inference", "ai inference"]
    },
    "dataset": {
      name: "Dataset",
      papers: [],
      aliases: ["dataset", "datasets", "training data", "data set"]
    },
    "vector database": {
      name: "Vector Database",
      papers: [
        { title: "Billion-scale Similarity Search with GPUs", authors: "Johnson et al.", year: 2017, arxiv_id: "1702.08734" }
      ],
      aliases: ["vector database", "vector db", "faiss", "pinecone", "weaviate", "qdrant", "milvus", "vector store"]
    },
    "human-in-the-loop": {
      name: "Human-in-the-Loop",
      papers: [
        { title: "Guidelines for Human-AI Interaction", authors: "Amershi et al.", year: 2019, arxiv_id: "1903.06833" }
      ],
      aliases: ["human-in-the-loop", "hitl", "human in the loop"]
    },
    "ab testing": {
      name: "A/B Testing",
      papers: [
        { title: "Online Controlled Experiments at Large Scale", authors: "Kohavi et al.", year: 2013 }
      ],
      aliases: ["ab testing", "a/b testing", "ab test", "online experiment"]
    },
    "inpainting": {
      name: "Inpainting",
      papers: [
        { title: "Context Encoders: Feature Learning by Inpainting", authors: "Pathak et al.", year: 2016, arxiv_id: "1604.07379" }
      ],
      aliases: ["inpainting", "inpaint"]
    },
    "normalization": {
      name: "Normalization",
      papers: [
        { title: "Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift", authors: "Ioffe & Szegedy", year: 2015, arxiv_id: "1502.03167" }
      ],
      aliases: ["normalization", "normalize", "normalized"]
    },
    "label": {
      name: "Label",
      papers: [],
      aliases: ["label", "labels", "ground truth", "annotation"]
    },
    "feature": {
      name: "Feature",
      papers: [],
      aliases: ["feature", "features", "feature vector", "feature engineering"]
    },
    "pipeline": {
      name: "ML Pipeline",
      papers: [
        { title: "Hidden Technical Debt in Machine Learning Systems", authors: "Sculley et al.", year: 2015 }
      ],
      aliases: ["pipeline", "ml pipeline", "data pipeline", "training pipeline"]
    },
    "serving": {
      name: "Model Serving",
      papers: [],
      aliases: ["serving", "model serving", "inference serving"]
    },
    "containerization": {
      name: "Containerization",
      papers: [],
      aliases: ["containerization", "container", "containers", "docker"]
    },
    "responsible ai": {
      name: "Responsible AI",
      papers: [
        { title: "Concrete Problems in AI Safety", authors: "Amodei et al.", year: 2016, arxiv_id: "1606.06565" }
      ],
      aliases: ["responsible ai", "responsible-ai", "rai", "ethical ai"]
    },
    "bias": {
      name: "AI Bias",
      papers: [
        { title: "Concrete Problems in AI Safety", authors: "Amodei et al.", year: 2016, arxiv_id: "1606.06565" }
      ],
      aliases: ["bias", "ai bias", "model bias", "algorithmic bias"]
    },
    "alignment": {
      name: "AI Alignment",
      papers: [
        { title: "Concrete Problems in AI Safety", authors: "Amodei et al.", year: 2016, arxiv_id: "1606.06565" }
      ],
      aliases: ["alignment", "ai alignment", "value alignment", "model alignment"]
    },
    "guardrails": {
      name: "Guardrails",
      papers: [],
      aliases: ["guardrails", "guardrail", "safety filter", "content filter"]
    },
    "latency": {
      name: "Latency",
      papers: [],
      aliases: ["latency", "response time", "inference latency"]
    },
    "throughput": {
      name: "Throughput",
      papers: [],
      aliases: ["throughput", "tokens per second", "tps"]
    },
    "scalability": {
      name: "Scalability",
      papers: [],
      aliases: ["scalability", "scaling", "scale"]
    },
    "deployment": {
      name: "Deployment",
      papers: [],
      aliases: ["deployment", "deploy", "model deployment", "production deployment"]
    },
    "rollback": {
      name: "Rollback",
      papers: [],
      aliases: ["rollback", "roll back", "revert"]
    },
    "canary release": {
      name: "Canary Release",
      papers: [],
      aliases: ["canary release", "canary deployment", "canary"]
    },
    "api key": {
      name: "API Key",
      papers: [],
      aliases: ["api key", "api-key", "api_token", "access token"]
    },
    "rate limit": {
      name: "Rate Limit",
      papers: [],
      aliases: ["rate limit", "rate-limit", "rate limiting", "throttling"]
    },
    "checkpoint": {
      name: "Checkpoint",
      papers: [],
      aliases: ["checkpoint", "model checkpoint", "checkpoints", "save checkpoint"]
    },
    "runtime": {
      name: "Runtime",
      papers: [],
      aliases: ["runtime", "model runtime", "inference runtime"]
    },
    "accelerator": {
      name: "AI Accelerator",
      papers: [],
      aliases: ["accelerator", "gpu", "tpu", "npu", "ai accelerator", "hardware accelerator"]
    },
    "notebook": {
      name: "Notebook",
      papers: [],
      aliases: ["notebook", "jupyter", "jupyter notebook", "colab"]
    },
    "logits": {
      name: "Logits",
      papers: [],
      aliases: ["logits", "logit", "logit output"]
    },
    "gradient": {
      name: "Gradient",
      papers: [
        { title: "Adam: A Method for Stochastic Optimization", authors: "Kingma & Ba", year: 2014, arxiv_id: "1412.6980" }
      ],
      aliases: ["gradient", "gradients", "gradient descent", "stochastic gradient"]
    },
    "denoising": {
      name: "Denoising",
      papers: [
        { title: "Denoising Diffusion Probabilistic Models", authors: "Ho et al.", year: 2020, arxiv_id: "2006.11239" }
      ],
      aliases: ["denoising", "denoise", "denoising step", "denoising process"]
    },
    "latent space": {
      name: "Latent Space",
      papers: [
        { title: "Auto-Encoding Variational Bayes", authors: "Kingma & Welling", year: 2013, arxiv_id: "1312.6114" }
      ],
      aliases: ["latent space", "latent", "latent representation", "latent vector"]
    },
    "outpainting": {
      name: "Outpainting",
      papers: [],
      aliases: ["outpainting", "outpaint", "extend image"]
    },
    "guidance": {
      name: "Classifier-Free Guidance",
      papers: [
        { title: "Diffusion Models Beat GANs on Image Synthesis", authors: "Dhariwal & Nichol", year: 2021, arxiv_id: "2105.05233" }
      ],
      aliases: ["guidance", "classifier-free guidance", "cfg", "cfg scale"]
    },
    "text-to-speech": {
      name: "Text-to-Speech (TTS)",
      papers: [
        { title: "Tacotron: Towards End-to-End Speech Synthesis", authors: "Wang et al.", year: 2017, arxiv_id: "1703.10135" }
      ],
      aliases: ["text-to-speech", "tts", "speech synthesis"]
    },
    "top-p": {
      name: "Nucleus Sampling (top-p)",
      papers: [
        { title: "The Curious Case of Neural Text Degeneration", authors: "Holtzman et al.", year: 2020, arxiv_id: "1904.09751" }
      ],
      aliases: ["top-p", "nucleus sampling", "top p", "nucleus"]
    },
    "temperature": {
      name: "Temperature Sampling",
      papers: [],
      aliases: ["temperature", "sampling temperature", "temperature slider"]
    },
    "context window": {
      name: "Context Window",
      papers: [],
      aliases: ["context window", "context length", "context size", "max context"]
    },
    "api endpoint": {
      name: "API Endpoint",
      papers: [],
      aliases: ["api endpoint", "endpoint", "rest endpoint", "api url"]
    },
    "rest api": {
      name: "REST API",
      papers: [],
      aliases: ["rest api", "restful api", "restful", "http api"]
    },
    "webhook": {
      name: "Webhook",
      papers: [],
      aliases: ["webhook", "webhooks", "callback url", "http callback"]
    },
    "sdk": {
      name: "SDK (Software Development Kit)",
      papers: [],
      aliases: ["sdk", "software development kit", "software kit", "client library"]
    },
    "cloud gpu": {
      name: "Cloud GPU",
      papers: [],
      aliases: ["cloud gpu", "gpu cloud", "cloud tpu", "managed gpu"]
    },
    "edge computing": {
      name: "Edge Computing",
      papers: [],
      aliases: ["edge computing", "edge inference", "on-device", "edge device"]
    },
    "model registry": {
      name: "Model Registry",
      papers: [],
      aliases: ["model registry", "model store", "model hub", "model catalog"]
    },
    "availability": {
      name: "Availability",
      papers: [],
      aliases: ["availability", "uptime", "high availability"]
    },
    "code completion": {
      name: "Code Completion",
      papers: [],
      aliases: ["code completion", "autocomplete", "code autocomplete", "ai code completion"]
    },
    "diff view": {
      name: "Diff View",
      papers: [],
      aliases: ["diff view", "diff", "code diff", "unified diff"]
    },
    "code review": {
      name: "Code Review",
      papers: [],
      aliases: ["code review", "pr review", "review", "automated code review"]
    },
    "oom": {
      name: "Out of Memory",
      papers: [],
      aliases: ["oom", "out of memory", "memory error", "out-of-memory"]
    },
    "seed": {
      name: "Random Seed",
      papers: [],
      aliases: ["seed", "random seed", "seed value", "rng seed"]
    },
    "sampler": {
      name: "Diffusion Sampler",
      papers: [],
      aliases: ["sampler", "sampling method", "noise scheduler", "euler", "dpm"]
    },
    "scheduler": {
      name: "Scheduler",
      papers: [],
      aliases: ["scheduler", "learning rate scheduler", "lr scheduler", "warmup scheduler"]
    },
    "text-to-video": {
      name: "Text-to-Video",
      papers: [],
      aliases: ["text-to-video", "t2v", "video generation", "text to video"]
    },
    "voice cloning": {
      name: "Voice Cloning",
      papers: [],
      aliases: ["voice cloning", "voice clone", "voice copy", "speaker cloning"]
    },
    "streaming": {
      name: "Streaming",
      papers: [],
      aliases: ["streaming", "stream", "sse", "server-sent events", "token streaming"]
    },
    "token limit": {
      name: "Token Limit",
      papers: [],
      aliases: ["token limit", "max tokens", "context tokens", "token budget"]
    },
    "retry": {
      name: "Retry",
      papers: [],
      aliases: ["retry", "auto retry", "retry logic", "exponential backoff"]
    },
    "fallback": {
      name: "Fallback",
      papers: [],
      aliases: ["fallback", "graceful degradation", "fallback model", "fallback strategy"]
    },
    "cost optimization": {
      name: "Cost Optimization",
      papers: [],
      aliases: ["cost optimization", "cost efficiency", "inference cost", "token cost"]
    },
    "model pull": {
      name: "Model Pull",
      papers: [],
      aliases: ["model pull", "pull model", "model download", "fetch model"]
    },
    "model push": {
      name: "Model Push",
      papers: [],
      aliases: ["model push", "push model", "model upload", "publish model"]
    },
    "inline suggestion": {
      name: "Inline Suggestion",
      papers: [],
      aliases: ["inline suggestion", "inline completion", "ghost suggestion"]
    },
    "multi-line suggestion": {
      name: "Multi-line Suggestion",
      papers: [],
      aliases: ["multi-line suggestion", "multiline completion", "block completion"]
    },
    "img2img": {
      name: "Image-to-Image",
      papers: [],
      aliases: ["img2img", "image-to-image", "i2i", "image2image"]
    },
    "sampling steps": {
      name: "Sampling Steps",
      papers: [],
      aliases: ["sampling steps", "denoising steps", "inference steps", "num steps"]
    },
    "mask": {
      name: "Mask",
      papers: [],
      aliases: ["mask", "image mask", "attention mask", "binary mask"]
    },
    "lyrics": {
      name: "Lyrics",
      papers: [],
      aliases: ["lyrics", "lyric", "song lyrics", "lyric generation"]
    },
    "fidelity": {
      name: "Fidelity",
      papers: [],
      aliases: ["fidelity", "high fidelity", "image fidelity", "reconstruction fidelity"]
    },
    "weight": {
      name: "Model Weight",
      papers: [],
      aliases: ["weight", "weights", "model weight", "weight matrix", "parameters"]
    },
    "system message": {
      name: "System Message",
      papers: [],
      aliases: ["system message", "system prompt", "system role", "system instruction"]
    },
    "model selection": {
      name: "Model Selection",
      papers: [],
      aliases: ["model selection", "model picker", "model chooser", "switch model"]
    },
    "snapshot": {
      name: "Snapshot",
      papers: [],
      aliases: ["snapshot", "state snapshot", "model snapshot", "env snapshot"]
    },
    "iteration": {
      name: "Iteration",
      papers: [],
      aliases: ["iteration", "iter", "iterate", "iteration count"]
    },
    "ghost text": {
      name: "Ghost Text",
      papers: [],
      aliases: ["ghost text", "ghost suggestion", "faded suggestion"]
    },
    "chat context": {
      name: "Chat Context",
      papers: [],
      aliases: ["chat context", "llm context", "prompt context"]
    },
    "traceback": {
      name: "Traceback",
      papers: [],
      aliases: ["traceback", "stack trace", "call stack", "error trace"]
    },
    "cell": {
      name: "Notebook Cell",
      papers: [],
      aliases: ["cell", "notebook cell", "code cell", "jupyter cell"]
    },
    "video-to-video": {
      name: "Video-to-Video",
      papers: [],
      aliases: ["video-to-video", "v2v", "video synthesis", "video2video"]
    },
    "variation": {
      name: "Variation",
      papers: [],
      aliases: ["variation", "image variation", "variations", "img variation"]
    },
    "voice model": {
      name: "Voice Model",
      papers: [],
      aliases: ["voice model", "voice clone model", "tts model", "custom voice"]
    },
    "chaos": {
      name: "Chaos Parameter",
      papers: [],
      aliases: ["chaos", "midjourney chaos", "chaos value"]
    },
    "stylize": {
      name: "Stylize Parameter",
      papers: [],
      aliases: ["stylize", "stylize parameter", "midjourney stylize", "style strength"]
    },
    "raw mode": {
      name: "Raw Mode",
      papers: [],
      aliases: ["raw mode", "raw", "raw output", "unprocessed"]
    },

    // ===== plan-B 扩展:ai-ecosystem(13)+ dev-tools(3),2026-07-09 =====
    "tool use": {
      name: "Tool Use / Function Calling",
      papers: [
        { title: "Gorilla: Large Language Model Connected with Massive APIs", authors: "Patil et al.", year: 2023, arxiv_id: "2305.15334" }
      ],
      aliases: ["tool use", "function calling", "tool calling", "function call", "tools", "tool"]
    },
    "memory": {
      name: "Memory (LLM agent memory hierarchy)",
      papers: [
        { title: "MemGPT: Towards LLMs as Operating Systems", authors: "Packer et al.", year: 2023, arxiv_id: "2310.08560" }
      ],
      aliases: ["memory", "agent memory", "long-term memory", "short-term memory", "episodic memory", "semantic memory"]
    },
    "persistent memory": {
      name: "Persistent Memory",
      papers: [
        { title: "MemGPT: Towards LLMs as Operating Systems", authors: "Packer et al.", year: 2023, arxiv_id: "2310.08560" }
      ],
      aliases: ["persistent memory", "long-term memory", "cross-session memory", "durable memory"]
    },
    "working memory": {
      name: "Working Memory",
      papers: [
        { title: "MemGPT: Towards LLMs as Operating Systems", authors: "Packer et al.", year: 2023, arxiv_id: "2310.08560" }
      ],
      aliases: ["working memory", "short-term memory", "context memory", "scratchpad memory"]
    },
    "react loop": {
      name: "ReAct (Reason + Act loop)",
      papers: [
        { title: "ReAct: Synergizing Reasoning and Acting in Language Models", authors: "Yao et al.", year: 2022, arxiv_id: "2210.03629" }
      ],
      aliases: ["react loop", "react", "reason act", "reason-act", "reasoning and acting", "react agent"]
    },
    "plan-and-execute": {
      name: "Plan-and-Execute (Plan-and-Solve prompting)",
      papers: [
        { title: "Plan-and-Solve Prompting: Improving Zero-Shot Chain-of-Thought Reasoning by Large Language Models", authors: "Wang et al.", year: 2023, arxiv_id: "2305.04091" }
      ],
      aliases: ["plan-and-execute", "plan and execute", "plan-and-solve", "plan solve", "planner executor", "planner-executor"]
    },
    "reasoning chain": {
      name: "Reasoning Chain (chain-of-thought family)",
      papers: [
        { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", authors: "Wei et al.", year: 2022, arxiv_id: "2201.11903" }
      ],
      aliases: ["reasoning chain", "reasoning trace", "thought chain", "thinking chain", "step by step reasoning"]
    },
    "reflection": {
      name: "Reflection / Self-Refine",
      papers: [
        { title: "Reflexion: Language Agents with Verbal Reinforcement Learning", authors: "Shinn et al.", year: 2023, arxiv_id: "2303.11366" }
      ],
      aliases: ["reflection", "self-reflection", "self reflection", "self-refine", "self refine", "verbal reinforcement", "reflexion"]
    },
    "token plan": {
      name: "Token Plan (subscription pricing model)",
      papers: [],
      aliases: ["token plan", "token-plan", "token subscription", "usage-based subscription"]
    },
    "subscription key": {
      name: "Subscription Key",
      papers: [],
      aliases: ["subscription key", "subscription-key", "sub key", "subkey"]
    },
    "quota": {
      name: "Quota / Rate Limit",
      papers: [],
      aliases: ["quota", "rate limit", "rate-limit", "rate limiting", "throttle", "throttling", "usage limit"]
    },
    "vault": {
      name: "Vault (knowledge repository)",
      papers: [],
      aliases: ["vault", "knowledge vault", "obsidian vault", "memory vault"]
    },
    "environment variable": {
      name: "Environment Variable",
      papers: [],
      aliases: ["environment variable", "env var", "envvar", "env variable"]
    },
    "dependency": {
      name: "Dependency (package dependency)",
      papers: [],
      aliases: ["dependency", "dependencies", "package dependency", "library dependency", "module dependency"]
    },
    "cache miss": {
      name: "Cache Miss / Eviction",
      papers: [],
      aliases: ["cache miss", "cache-miss", "cache eviction", "eviction", "cache thrash"]
    }
  };

  // Normalize: lowercase, strip punctuation (keep letters/digits/hyphen/space), collapse whitespace.
  function _norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9\s\-]/g, '').replace(/\s+/g, ' ').trim();
  }

  // Concept → Chinese label. Used by the concept badge so it shows the
  // Chinese concept name instead of the English one. Pure proper nouns like
  // GPT/BERT/Whisper keep their English name with a brief Chinese gloss.
  const NAME_ZH = {
    "Transformer": "Transformer 架构",
    "Attention Mechanism": "注意力机制",
    "Fine-tuning": "微调",
    "Prompt Engineering": "提示工程",
    "Tokenization": "分词",
    "Diffusion Model": "扩散模型",
    "Dropout": "随机失活",
    "Batch Normalization": "批归一化（BatchNorm）",
    "Backpropagation": "反向传播",
    "Chain-of-Thought": "思维链",
    "Self-Supervised Learning": "自监督学习",
    "MoE (Mixture of Experts)": "混合专家模型",
    "Quantization": "量化",
    "Pruning": "模型剪枝",
    "Few-shot Learning": "少样本学习",
    "Zero-shot Learning": "零样本学习",
    "Encoder-Decoder": "编码器-解码器",
    "Hallucination": "幻觉",
    "Whisper": "Whisper（语音识别/气声模式）",
    "Supervised Learning": "监督学习",
    "Unsupervised Learning": "无监督学习",
    "Early Stopping": "早停法",
    "Transfer Learning": "迁移学习",
    "Data Augmentation": "数据增强",
    "Accuracy": "准确率",
    "Precision": "精确率",
    "Recall": "召回率",
    "F1 Score": "F1 分数",
    "Perplexity": "困惑度",
    "AUC-ROC": "ROC 曲线下面积",
    "Inference": "推理",
    "Dataset": "数据集",
    "Inpainting": "局部重绘",
    "Normalization": "归一化",
    "Label": "标签",
    "Feature": "特征",
    "Containerization": "容器化",
    "Responsible AI": "负责任 AI",
    "Guardrails": "安全护栏",
    "Latency": "延迟",
    "Throughput": "吞吐量",
    "Scalability": "可扩展性",
    "Deployment": "部署",
    "Rollback": "回滚",
    "Checkpoint": "检查点",
    "Runtime": "运行时",
    "AI Accelerator": "AI 加速器",
    "Notebook": "Jupyter Notebook",
    "Logits": "对数概率",
    "Gradient": "梯度",
    "Denoising": "去噪",
    "Latent Space": "潜空间",
    "Outpainting": "扩展绘制",
    "Classifier-Free Guidance": "提示词引导强度（CFG）",
    "Text-to-Speech (TTS)": "文字转语音",
    "Nucleus Sampling (top-p)": "核采样 Top-p",
    "Temperature Sampling": "温度采样",
    "Context Window": "上下文窗口",
    "API Endpoint": "API 端点",
    "REST API": "RESTful API",
    "Webhook": "Webhook 回调",
    "SDK (Software Development Kit)": "SDK（软件开发工具包）",
    "Cloud GPU": "云 GPU 实例",
    "Availability": "可用性",
    "Code Completion": "代码补全",
    "Diff View": "差异视图",
    "Code Review": "代码审查",
    "Random Seed": "随机种子",
    "Diffusion Sampler": "采样器",
    "Scheduler": "调度器",
    "Text-to-Video": "文生视频",
    "Voice Cloning": "语音克隆",
    "Streaming": "流式输出",
    "Token Limit": "Token 限制",
    "Retry": "重试",
    "Fallback": "降级 / Fallback",
    "Model Pull": "拉取模型",
    "Model Push": "推送模型",
    "Inline Suggestion": "内联建议",
    "Multi-line Suggestion": "多行建议",
    "Image-to-Image": "图生图",
    "Sampling Steps": "采样步数",
    "Mask": "遮罩",
    "Lyrics": "歌词",
    "Fidelity": "保真度",
    "Model Weight": "模型权重",
    "System Message": "系统消息",
    "Model Selection": "模型选择",
    "Snapshot": "快照",
    "Iteration": "迭代次数",
    "Ghost Text": "幽灵文本",
    "Chat Context": "对话上下文",
    "Traceback": "错误回溯",
    "Notebook Cell": "代码单元格",
    "Video-to-Video": "视频转视频",
    "Variation": "变体",
    "Voice Model": "语音模型",
    "Chaos Parameter": "多样性 Chaos",
    "Stylize Parameter": "风格化 Stylize",
    "Raw Mode": "Raw 模式",
    "Environment Variable": "环境变量",
    "Dependency (package dependency)": "依赖项",
    "Cache Miss / Eviction": "缓存未命中",
    "RLHF (Reinforcement Learning from Human Feedback)": "RLHF（基于人类反馈的强化学习）",
    "Embeddings": "嵌入表示",
    "RAG (Retrieval-Augmented Generation)": "RAG（检索增强生成）",
    "GAN (Generative Adversarial Network)": "GAN（生成对抗网络）",
    "VAE (Variational Autoencoder)": "VAE（变分自编码器）",
    "CNN (Convolutional Neural Network)": "CNN（卷积神经网络）",
    "RNN (Recurrent Neural Network)": "RNN（循环神经网络）",
    "SGD (Stochastic Gradient Descent)": "SGD（随机梯度下降）",
    "BERT": "BERT（双向编码预训练）",
    "GPT": "GPT（生成式预训练 Transformer）",
    "LLM (Large Language Model)": "LLM（大语言模型）",
    "Multi-modal Learning": "多模态学习",
    "LoRA (Low-Rank Adaptation)": "LoRA（低秩适应模型）",
    "AI Agent": "AI 智能体",
    "Knowledge Distillation": "知识蒸馏",
    "BLEU Score": "BLEU 分数",
    "ROUGE Score": "ROUGE 分数",
    "Stable Diffusion": "Stable Diffusion（扩散模型）",
    "Layer Normalization": "层归一化",
    "Vector Database": "向量数据库",
    "Human-in-the-Loop": "人机协同（HITL）",
    "A/B Testing": "A/B 对比测试",
    "ML Pipeline": "数据处理流水线",
    "Model Serving": "模型服务",
    "AI Bias": "AI 偏见",
    "AI Alignment": "AI 对齐",
    "Canary Release": "金丝雀发布",
    "API Key": "API 密钥",
    "Rate Limit": "速率限制",
    "Edge Computing": "边缘计算",
    "Model Registry": "模型注册表",
    "Out of Memory": "内存不足（OOM）",
    "Cost Optimization": "成本优化",
    "Tool Use / Function Calling": "工具调用 / Function Calling",
    "Memory (LLM agent memory hierarchy)": "智能体记忆层级",
    "Persistent Memory": "持久记忆",
    "Working Memory": "工作记忆",
    "ReAct (Reason + Act loop)": "ReAct（推理 + 行动循环）",
    "Plan-and-Execute (Plan-and-Solve prompting)": "规划执行提示",
    "Reasoning Chain (chain-of-thought family)": "推理链（思维链家族）",
    "Reflection / Self-Refine": "反思自迭代",
    "Token Plan (subscription pricing model)": "Token 套餐",
    "Subscription Key": "订阅密钥",
    "Quota / Rate Limit": "配额 / 速率限制",
    "Vault (knowledge repository)": "知识库"
  };

  function _format(c) {
    if (!c) return null;
    const papers = Array.isArray(c.papers) ? c.papers.slice() : [];
    const primary = papers.find(function (p) { return p && p.arxiv_id; }) || papers[0];
    const primaryUrl = primary && primary.arxiv_id ? 'https://arxiv.org/abs/' + primary.arxiv_id : '';
    return {
      name: c.name || '',
      nameZh: NAME_ZH[c.name] || '',
      papers: papers,
      primaryUrl: primaryUrl,
      primaryTitle: primary ? (primary.title || '') : '',
      primaryAuthors: primary ? (primary.authors || '') : '',
      primaryYear: primary ? (primary.year || '') : '',
      arxiv_id: primary ? (primary.arxiv_id || '') : ''
    };
  }

  // Look up a canonical concept for the given term. Returns { name, papers, primaryUrl, ... } or null.
  function suggest(termEn) {
    if (!termEn || typeof termEn !== 'string') return null;
    const norm = _norm(termEn);
    if (!norm) return null;

    // 1) Direct key match.
    if (Object.prototype.hasOwnProperty.call(DATA, norm)) return _format(DATA[norm]);

    // 2) Exact alias match.
    let hit = null;
    for (const key in DATA) {
      const c = DATA[key];
      const aliases = Array.isArray(c.aliases) ? c.aliases : [key];
      for (let i = 0; i < aliases.length; i++) {
        if (_norm(aliases[i]) === norm) { hit = c; break; }
      }
      if (hit) break;
    }
    if (hit) return _format(hit);

    // 3) Substring match: does any alias appear inside the term?
    //    e.g. "Fine-tuning approach" should still resolve to Fine-tuning.
    for (const key in DATA) {
      const c = DATA[key];
      const aliases = Array.isArray(c.aliases) ? c.aliases : [key];
      for (let i = 0; i < aliases.length; i++) {
        const na = _norm(aliases[i]);
        if (na.length >= 4 && norm.indexOf(na) !== -1) return _format(c);
      }
    }

    return null;
  }

  // List all concepts (for settings/debug).
  function list() {
    const out = [];
    for (const key in DATA) out.push(_format(DATA[key]));
    return out.filter(Boolean);
  }

  window.Concept = {
    suggest: suggest,
    list: list,
    _norm: _norm
  };
})();
