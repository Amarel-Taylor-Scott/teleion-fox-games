#!/bin/sh
# Builds the image and puts it into ECR. Prints the full address of the image.   REGION=us-east-2 AWS_PROFILE=... deploy/aws/push.sh
set -e; cd "$(dirname "$0")/../.."; REGION=${REGION:-us-east-2}; ID=$(aws sts get-caller-identity --query Account --output text); HOST=$ID.dkr.ecr.$REGION.amazonaws.com; TAG=$(git rev-parse --short HEAD)
docker build --platform linux/amd64 -q -t teleion-games:dev . >&2
aws ecr describe-repositories --region $REGION --repository-names teleion-games >/dev/null 2>&1 || aws ecr create-repository --region $REGION --repository-name teleion-games --image-scanning-configuration scanOnPush=true >/dev/null
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $HOST >&2 2>/dev/null
docker tag teleion-games:dev $HOST/teleion-games:$TAG; docker push -q $HOST/teleion-games:$TAG >&2; docker logout $HOST >&2; echo $HOST/teleion-games:$TAG
