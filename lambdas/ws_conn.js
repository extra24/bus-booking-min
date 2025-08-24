import {
  DynamoDBClient,
  PutItemCommand,
  DeleteItemCommand,
} from "@aws-sdk/client-dynamodb";

const REGION = process.env.AWS_REGION || process.env.REGION || "ap-northeast-2";
const CONNECTIONS_TABLE = process.env.CONNECTIONS_TABLE || "Connections";
const ddb = new DynamoDBClient({ region: REGION });

export const handler = async (event) => {
  const route = event.requestContext?.routeKey;
  const connectionId = event.requestContext?.connectionId;
  const headers = {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
  };

  try {
    if (route === "$connect") {
      await ddb.send(
        new PutItemCommand({
          TableName: CONNECTIONS_TABLE,
          Item: { connectionId: { S: connectionId } },
        })
      );
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
    }
    if (route === "$disconnect") {
      await ddb.send(
        new DeleteItemCommand({
          TableName: CONNECTIONS_TABLE,
          Key: { connectionId: { S: connectionId } },
        })
      );
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
    }
    return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
  } catch (e) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: String(e) }),
    };
  }
};
