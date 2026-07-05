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
    }
  };

  // Normalize: lowercase, strip punctuation (keep letters/digits/hyphen/space), collapse whitespace.
  function _norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9\s\-]/g, '').replace(/\s+/g, ' ').trim();
  }

  function _format(c) {
    if (!c) return null;
    const papers = Array.isArray(c.papers) ? c.papers.slice() : [];
    const primary = papers.find(function (p) { return p && p.arxiv_id; }) || papers[0];
    const primaryUrl = primary && primary.arxiv_id ? 'https://arxiv.org/abs/' + primary.arxiv_id : '';
    return {
      name: c.name || '',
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
