FROM golang:1.24-alpine AS build
WORKDIR /src
COPY go .
RUN go build -o /tasks-demo .
FROM alpine:3.23
WORKDIR /app/go
COPY fixtures.json /app/fixtures.json
COPY --from=build /tasks-demo /usr/local/bin/tasks-demo
ENV DEMO_HOST=0.0.0.0
USER 65534
CMD ["tasks-demo"]
