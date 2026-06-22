# AI 媒体工具常见英语词汇

> 涵盖 Midjourney / DALL-E / Stable Diffusion / ComfyUI / Runway / Suno / ElevenLabs 等 AI 媒体工具

## 图像生成
prompt | 提示词 | Write a detailed prompt for the image you want to generate
negative prompt | 负面提示 | Use negative prompt to exclude unwanted elements
seed | 随机种子 | Use seed 42 for reproducible results
aspect ratio | 宽高比 | Set aspect ratio to 16:9 for a widescreen image
upscale | 放大 | Upscale the generated image to 4K resolution
denoising | 去噪 | Adjust the denoising strength to control image changes
sampling steps | 采样步数 | Lower sampling steps for faster generation
CFG scale | 提示词引导强度 | Increase CFG scale for closer prompt adherence
batch size | 批量大小 | Set batch size to 4 to generate four images at once
checkpoint | 检查点 | Load the latest Stable Diffusion checkpoint for better quality
LoRA | 低秩适应模型 | Apply a LoRA to add a specific art style
VAE | 变分自编码器 | Use a separate VAE file for better color accuracy
sampler | 采样器 | Try the DPM++ 2M Karras sampler for faster convergence
latent space | 潜空间 | The diffusion process operates in latent space
inpainting | 局部重绘 | Use inpainting to replace a specific area of the image
outpainting | 扩展绘制 | Outpainting extends the canvas beyond the original boundaries
img2img | 图生图 | Use img2img mode to transform an existing image
resolution | 分辨率 | Set the resolution to 1024x1024 for square output
tile | 平铺 | Enable tile mode for seamless repeating patterns
weight | 权重 | Assign higher weight to keywords you want emphasized
remaster | 重制 | Use remaster to enhance an older generation
stylize | 风格化 | Increase stylize for more artistic results
raw mode | 原始模式 | Switch to raw mode for less automatic enhancement
chaos | 混乱度 | Set higher chaos for more diverse compositions

## 视频生成与编辑
keyframe | 关键帧 | Insert a keyframe to define the start of animation
interpolation | 插帧 | Use frame interpolation for smooth slow-motion video
motion brush | 运动画笔 | Paint the motion brush to define movement areas
text-to-video | 文生视频 | Generate a short clip from your text prompt
video-to-video | 视频转视频 | Apply a new style to existing footage
timeline | 时间线 | Drag clips onto the timeline to arrange the sequence
render | 渲染 | The final render takes about 5 minutes for 1080p
generation | 生成 | Each video generation costs one credit
erase | 移除 | Use erase tool to remove objects from every frame
extend | 延伸 | Extend the video by adding 4 more seconds of content
fade | 淡入淡出 | Apply a fade-in effect at the beginning
transition | 转场 | Add a smooth transition between two clips
mask | 遮罩 | Draw a mask to apply effects only to that area

## 音频与语音合成
voice cloning | 语音克隆 | Upload a 30-second sample for voice cloning
text-to-speech | 文字转语音 | The TTS model generates natural narration
voice model | 语音模型 | Switch to a different voice model for tone
pitch | 音高 | Adjust pitch to make the voice sound younger or deeper
speed | 语速 | Increase speed for faster delivery
stability | 稳定性 | Lower stability allows more emotional variation
clarity | 清晰度 | Set clarity higher to reduce background artifacts
style exaggeration | 风格夸张度 | Increase for more dramatic expression
custom generation | 自定义生成 | Use custom generation for lyrics and style
instrumental | 伴奏 | Generate an instrumental track without vocals
lyrics | 歌词 | Paste your lyrics for the AI to compose a melody
duration | 时长 | Set the audio clip duration to 30 seconds
genre | 音乐风格 | Choose pop, rock, or lo-fi for your song
chorus | 副歌 | The chorus is the most energetic part of the song
intro | 前奏 | The intro sets the mood before vocals begin
outro | 尾声 | The outro fades out to end the track
stem | 音轨分轨 | Export the vocal stem separately from the instrumental
sound effect | 音效 | Generate sound effects like footsteps or rain
whisper | 耳语 | Some voice models support whisper mode
variation | 变体 | Generate three variations with different intonations

## 参数与通用设置
iteration | 迭代次数 | Each iteration refines the result
thumbnail | 缩略图 | Click the thumbnail to preview the full result
queue | 队列 | Your job has been added to the queue
progress bar | 进度条 | The progress bar shows remaining time
cancel | 取消 | Cancel the current job to adjust your prompt
version | 版本 | Use version 6 for the best photorealism
preset | 预设 | Apply a preset with optimized settings
profile | 配置文件 | Save your settings as a profile for quick access
history | 历史记录 | Browse your generation history to reuse past results
gallery | 作品集 | Share your creations in the community gallery
export | 导出 | Export the final result in PNG format
format | 格式 | Choose JPEG for smaller file size
quality | 质量 | Set quality to 100 for maximum detail
ratio | 比例 | The standard ratio for Instagram is 1:1
dimension | 尺寸 | Max dimension is 2048 pixels
fidelity | 保真度 | Higher fidelity preserves more details
guidance | 引导 | Guidance scale determines prompt adherence
scheduler | 调度器 | Change scheduler to affect the noise schedule
snapshot | 快照 | Take a snapshot of your workflow to save the node layout
node | 节点 | Connect the Checkpoint Loader node to KSampler
workflow | 工作流 | Share your ComfyUI workflow for reproducibility
