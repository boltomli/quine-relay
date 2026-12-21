# Separate experiment image: pinned latest JS/TS runtimes + compilers + C/C++ compilers.
# Default base stays the pinned upstream digest; override BASE_IMAGE for a registry mirror.
ARG BASE_IMAGE=ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd
FROM ${BASE_IMAGE}

ENV DEBIAN_FRONTEND=noninteractive
ENV PATH=/opt/toolchains/bin:/opt/toolchains/js/node_modules/.bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

COPY experiments/toolchain-variants/env/packages.txt /tmp/toolchain-packages.txt
RUN tr -d '\r' < /tmp/toolchain-packages.txt > /tmp/toolchain-packages.lf.txt \
 && apt-get update \
 && xargs -r apt-get install -y --no-install-recommends < /tmp/toolchain-packages.lf.txt \
 && rm -rf /var/lib/apt/lists/* /tmp/toolchain-packages.*

WORKDIR /work

COPY experiments/toolchain-variants/env /opt/toolchains/env
RUN sed -i 's/\r$//' /opt/toolchains/env/provision.sh /opt/toolchains/env/toolchain.env \
 && sh /opt/toolchains/env/provision.sh

# Probes baked for standalone runs; bind-mount the repo at /work to edit without rebuilding.
COPY experiments/toolchain-variants/probes /work/experiments/toolchain-variants/probes
COPY experiments/toolchain-variants/toolchain.json /work/experiments/toolchain-variants/toolchain.json
RUN find experiments/toolchain-variants/probes -type f -exec sed -i 's/\r$//' {} + \
 && sed -i 's/\r$//' experiments/toolchain-variants/toolchain.json

# CLI baked at /opt/selfprint and exposed as `selfprint` on PATH.
COPY experiments/toolchain-variants/cli /opt/selfprint
RUN chmod +x /opt/selfprint/selfprint.mjs \
 && sed -i 's/\r$//' /opt/selfprint/selfprint.mjs \
 && ln -sf /opt/selfprint/selfprint.mjs /opt/toolchains/bin/selfprint

CMD ["node", "experiments/toolchain-variants/probes/run-probes.mjs"]
