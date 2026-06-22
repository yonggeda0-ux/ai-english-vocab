# AI/ML 核心技术术语

> 涵盖模型架构、训练方法、评估指标、数据处理、推理部署、前沿技术六大类

## 模型架构
LLM | 大语言模型 | LLMs like GPT-4 can generate coherent paragraphs across virtually any topic
Transformer | Transformer 架构 | The Transformer architecture replaced RNNs as the dominant model for sequence tasks
RNN | 循环神经网络 | RNNs process sequential data step by step, maintaining a hidden state
CNN | 卷积神经网络 | CNNs use convolutional filters to extract spatial features from images
GAN | 生成对抗网络 | A GAN pits a generator against a discriminator to produce realistic images
VAE | 变分自编码器 | VAEs learn a latent representation by encoding inputs into a distribution
Diffusion Model | 扩散模型 | Diffusion models generate images by gradually denoising random noise
MoE (Mixture of Experts) | 混合专家模型 | MoE activates only a subset of parameters per token for efficiency
Encoder-Decoder | 编码器-解码器 | The encoder maps input to a latent vector, the decoder reconstructs output
Attention Mechanism | 注意力机制 | Attention weights let the model focus on relevant parts of the input

## 训练方法
Fine-tuning | 微调 | Fine-tune a pretrained model on domain data to adapt it to specialized tasks
RLHF | 基于人类反馈的强化学习 | RLHF aligns model outputs with human preferences through reward training
Transfer Learning | 迁移学习 | Transfer learning reuses features from one model for a different task
Backpropagation | 反向传播 | Backpropagation computes gradients by propagating error backward through layers
SGD | 随机梯度下降 | SGD updates weights using a random mini-batch of training examples
Dropout | 随机失活 | Dropout randomly zeroes out neurons during training to reduce overfitting
Batch Normalization | 批归一化 | Batch normalization stabilizes training by normalizing layer inputs
Gradient Descent | 梯度下降 | Gradient descent moves weights in the direction of steepest error decrease
Early Stopping | 早停法 | Early stopping halts training when validation performance stops improving
Supervised Learning | 监督学习 | Supervised learning maps input-output pairs using labeled data
Unsupervised Learning | 无监督学习 | Unsupervised learning discovers patterns in data without labels
Self-Supervised Learning | 自监督学习 | Self-supervised learning generates pseudo-labels from the input itself

## 评估指标
Accuracy | 准确率 | Accuracy measures the proportion of correct predictions among all predictions
Precision | 精确率 | Precision measures how many positive predictions were actually correct
Recall | 召回率 | Recall measures how many actual positive cases were correctly identified
F1 Score | F1 分数 | F1 is the harmonic mean of precision and recall for imbalanced data
Perplexity | 困惑度 | Perplexity quantifies how well a language model predicts text
BLEU | BLEU 分数 | BLEU evaluates translation by comparing n-gram overlap with human references
ROUGE | ROUGE 分数 | ROUGE measures summarization quality by counting overlapping n-grams
AUC-ROC | ROC 曲线下面积 | AUC-ROC measures the model's ability to distinguish classes

## 数据处理
Tokenization | 分词 | Tokenization splits raw text into tokens the model can process
Embedding | 嵌入表示 | Embeddings map discrete tokens into dense continuous vector spaces
Normalization | 归一化 | Normalization scales features to a standard range for stable training
Data Augmentation | 数据增强 | Data augmentation applies transforms to expand the training set
Dataset | 数据集 | The dataset must be representative of the real-world distribution
Label | 标签 | Each sample has a ground-truth label indicating its category
Feature | 特征 | Feature engineering selects predictive input dimensions
Pipeline | 数据处理流水线 | A data pipeline chains preprocessing steps like cleaning and tokenizing

## 推理部署
Inference | 推理 | Inference is the forward pass where a trained model generates predictions
Quantization | 量化 | Quantization reduces weights from FP16 to INT4, shrinking memory by 4x
Distillation | 知识蒸馏 | Knowledge distillation trains a small student to mimic a large teacher
Serving | 模型服务 | Model serving exposes the model via an API endpoint for predictions
Containerization | 容器化 | Containerization packages the model and dependencies into a Docker image
Pruning | 模型剪枝 | Pruning removes unimportant weights to speed up inference

## 前沿技术
RAG (Retrieval Augmented Generation) | 检索增强生成 | RAG retrieves documents and feeds them into LLM context
Agent | 智能体 | An AI agent autonomously plans subtasks and calls tools toward a goal
Chain-of-Thought | 思维链 | Chain-of-thought prompting asks the model to reason step by step
Multi-modal | 多模态 | Multi-modal models process text, images, audio, and video simultaneously
Few-shot Learning | 少样本学习 | Few-shot learning generalizes from just a few labeled examples
Zero-shot Learning | 零样本学习 | Zero-shot classification recognizes categories never trained on
Prompt Engineering | 提示工程 | Prompt engineering crafts input instructions to steer model outputs
