#!/bin/sh
# Starts the site on AWS, or puts a new version into service there.   deploy/aws/up.sh IMAGE [DOMAIN] [ALLOW_FROM]
# Remove it with: aws cloudformation delete-stack --stack-name teleion-games   (the disk with the grove is kept as a snapshot)
set -e; cd "$(dirname "$0")"; REGION=${REGION:-us-east-2}; STACK=${STACK:-teleion-games}; out() { aws cloudformation describe-stacks --region $REGION --stack-name $STACK --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text 2>/dev/null; }
M=$(out Machine || true)
if [ -z "$M" ]; then aws cloudformation deploy --region $REGION --stack-name $STACK --template-file games.yaml --capabilities CAPABILITY_IAM --parameter-overrides Image=$1 Domain=${2:-} AllowFrom=${3:-0.0.0.0/0} Zone=${ZONE:-${REGION}a} >&2
else # the machine is there: change only what runs on it
  C=$(aws ssm send-command --region $REGION --instance-ids $M --document-name AWS-RunShellScript --parameters "commands=[\"/usr/local/bin/games-run $1\"]" --query Command.CommandId --output text)
  for i in $(seq 60); do sleep 3; S=$(aws ssm get-command-invocation --region $REGION --command-id $C --instance-id $M --query Status --output text 2>/dev/null || true); case $S in Success) break;; Failed|TimedOut|Cancelled) aws ssm get-command-invocation --region $REGION --command-id $C --instance-id $M --query '[StandardOutputContent,StandardErrorContent]' --output text >&2; exit 1;; esac; done; [ "$S" = Success ] || { echo "no answer from the machine" >&2; exit 1; }
fi
out Ip
