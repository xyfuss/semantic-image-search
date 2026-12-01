FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/opt/hf

WORKDIR /app

# CPU-only PyTorch first: the default wheel pulls in gigabytes of CUDA libraries
# that a CPU container never uses. If requirements.txt pins a different torch
# version, pip will replace this one, so keep the pin loose (or drop it).
RUN pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu

COPY requirements.txt .
RUN pip install -r requirements.txt

# Download the CLIP weights at build time so containers start without a
# multi-hundred-MB download (this is what timed out the worker locally).
# Keep the model name and pretrained tag identical to app/embedding.py.
RUN python -c "import open_clip; open_clip.create_model_and_transforms('ViT-B-32', pretrained='laion2b_s34b_b79k')"

COPY . .

# Run as a non-root user; it needs read access to the model cache.
RUN useradd --create-home appuser && chmod -R a+rX /opt/hf
USER appuser

EXPOSE 8000
CMD ["sh", "./start.sh"]
