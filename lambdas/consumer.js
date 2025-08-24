import {
  DynamoDBClient,
  UpdateItemCommand,
  ScanCommand,
  DeleteItemCommand,
} from "@aws-sdk/client-dynamodb";
import {
  ApiGatewayManagementApiClient,
  PostToConnectionCommand,
} from "@aws-sdk/client-apigatewaymanagementapi";

const REGION = process.env.AWS_REGION || process.env.REGION || "ap-northeast-2";
const STATS_TABLE = process.env.STATS_TABLE || "Stats";
const CONNECTIONS_TABLE = process.env.CONNECTIONS_TABLE || "Connections";
const WS_ENDPOINT = process.env.WS_ENDPOINT || ""; // https://<WS_API_ID>.execute-api.../prod (관리 API)

const ddb = new DynamoDBClient({ region: REGION });

async function addCounters({ processed = 0, success = 0 }) {
  const expr = [];
  const names = {};
  const values = {};
  if (processed) {
    expr.push("ADD #p :p");
    names["#p"] = "processed";
    values[":p"] = { N: String(processed) };
  }
  if (success) {
    expr.push("ADD #s :s");
    names["#s"] = "success";
    values[":s"] = { N: String(success) };
  }
  if (!expr.length) return;
  await ddb.send(
    new UpdateItemCommand({
      TableName: STATS_TABLE,
      Key: { id: { S: "total" } },
      UpdateExpression: expr.join(" "),
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
    })
  );
}

async function broadcast(stats) {
  if (!WS_ENDPOINT) return;
  const mgmt = new ApiGatewayManagementApiClient({ endpoint: WS_ENDPOINT });
  const cons = await ddb.send(
    new ScanCommand({
      TableName: CONNECTIONS_TABLE,
      ProjectionExpression: "connectionId",
    })
  );
  const data = Buffer.from(JSON.stringify({ type: "stats", payload: stats }));
  await Promise.all(
    (cons.Items || []).map(async (it) => {
      const id = it.connectionId.S;
      try {
        await mgmt.send(
          new PostToConnectionCommand({ ConnectionId: id, Data: data })
        );
      } catch (err) {
        // Stale(410) 정리
        if (err?.$metadata?.httpStatusCode === 410) {
          await ddb.send(
            new DeleteItemCommand({
              TableName: CONNECTIONS_TABLE,
              Key: { connectionId: { S: id } },
            })
          );
        }
      }
    })
  );
}

export const handler = async (event) => {
  // 단순 처리: 모두 성공 처리
  const count = (event.Records || []).length;
  if (!count) return { ok: true };

  await addCounters({ processed: count, success: count });
  // 브로드캐스트: processed/success 증가치만 보내도 충분
  await broadcast({ processed: undefined, success: undefined }); // 생략 가능(Stats는 GET /api/stats로 반영)
  return { ok: true };
};
