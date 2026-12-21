# Pinned upstream base. To build through a registry mirror, pass the same tag + digest:
#   --build-arg BASE_IMAGE=<mirror>/library/ubuntu:26.04@sha256:a841...
ARG BASE_IMAGE=ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd
FROM ${BASE_IMAGE}

ENV DEBIAN_FRONTEND=noninteractive

# apt layer before source copies so edits to the demo do not re-run apt.
COPY demo/media-relay/env/packages.txt /tmp/media-relay-packages.txt
RUN tr -d '\r' < /tmp/media-relay-packages.txt > /tmp/media-relay-packages.lf.txt \
 && apt-get update \
 && xargs -r apt-get install -y --no-install-recommends < /tmp/media-relay-packages.lf.txt \
 && rm -rf /var/lib/apt/lists/* /tmp/media-relay-packages.txt /tmp/media-relay-packages.lf.txt

WORKDIR /work

# Toolchain inputs only: the full repo is never copied into the image. The toolchain lives in
# /opt/media-relay so bind-mounting the repo (or anything else) at /work cannot hide npiet / Vlt.exe.
COPY vendor/Makefile vendor/npiet-1.3e.tar.gz vendor/Velato_0_1.zip /opt/media-relay/vendor/
COPY demo/media-relay/env /opt/media-relay/demo/media-relay/env
RUN sed -i 's/\r$//' /opt/media-relay/demo/media-relay/env/provision.sh /opt/media-relay/vendor/Makefile \
 && sh /opt/media-relay/demo/media-relay/env/provision.sh --no-apt

# Demo sources for standalone runs. Bind-mount the repo at /work (or demo/media-relay at
# /work/demo/media-relay) to edit without rebuilding.
COPY demo/media-relay/*.mjs demo/media-relay/toolchain.json /work/demo/media-relay/
RUN sed -i 's/\r$//' demo/media-relay/*.mjs demo/media-relay/*.json

CMD ["node", "demo/media-relay/run.mjs"]
