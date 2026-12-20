FROM ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd

ENV DEBIAN_FRONTEND=noninteractive

# apt layer before COPY . so edits to the demo do not re-run apt.
COPY demo/media-relay/env/packages.txt /tmp/media-relay-packages.txt
RUN apt-get update \
 && xargs -r apt-get install -y --no-install-recommends < /tmp/media-relay-packages.txt \
 && rm -rf /var/lib/apt/lists/* /tmp/media-relay-packages.txt

WORKDIR /work

COPY . /work

RUN sh demo/media-relay/env/provision.sh --no-apt

CMD ["node", "demo/media-relay/run.mjs"]
