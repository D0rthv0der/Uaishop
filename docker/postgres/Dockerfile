FROM postgres:16

RUN apt-get update \
  && apt-get install -y --no-install-recommends gocryptfs fuse3 \
  && rm -rf /var/lib/apt/lists/* \
  && sed -i 's/^#user_allow_other/user_allow_other/' /etc/fuse.conf \
  || true

COPY entrypoint-cipher.sh /usr/local/bin/entrypoint-cipher.sh
RUN sed -i 's/\r$//' /usr/local/bin/entrypoint-cipher.sh \
  && chmod +x /usr/local/bin/entrypoint-cipher.sh

ENTRYPOINT ["entrypoint-cipher.sh"]
CMD ["postgres"]
