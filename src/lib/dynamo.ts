import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

var region = process.env.DYNAMO_REGION || process.env.AWS_REGION || "eu-central-1";
var staticAccessKey = process.env.DYNAMO_ACCESS_KEY_ID;
var staticSecretKey = process.env.DYNAMO_SECRET_ACCESS_KEY;

var client = new DynamoDBClient({
  region: region,
  ...(staticAccessKey && staticSecretKey ? {
    credentials: {
      accessKeyId: staticAccessKey,
      secretAccessKey: staticSecretKey,
    },
  } : {}),
});

export var db = DynamoDBDocumentClient.from(client);

var vinCacheTable = process.env.DYNAMO_VIN_CACHE_TABLE || "vin_cache";
var wmiTable = process.env.DYNAMO_WMI_TABLE || "wmi_directory";
var dynamoDisabled = process.env.DYNAMO_DISABLED === "true";
var warnedAuthFailure = false;

function isAuthOrCredentialError(e: any): boolean {
  var text = String((e && (e.name || e.__type || e.message)) || "");
  return /CredentialsProviderError|UnrecognizedClient|InvalidSignature|security token|credentials/i.test(text);
}

function handleDynamoError(operation: string, e: any) {
  if (isAuthOrCredentialError(e)) {
    dynamoDisabled = true;
    if (!warnedAuthFailure) {
      warnedAuthFailure = true;
      console.warn("[DynamoDB] cache disabled after credential/auth error during " + operation + ".");
    }
    return;
  }
  console.error("DynamoDB " + operation + " error:", e);
}

export async function getVinCache(vin: string) {
  if (dynamoDisabled) return null;
  try {
    var res = await db.send(new GetCommand({ TableName: vinCacheTable, Key: { vin: vin } }));
    return res.Item || null;
  } catch (e) {
    handleDynamoError("get", e);
    return null;
  }
}

export async function putVinCache(item: Record<string, any>) {
  if (dynamoDisabled) return false;
  try {
    await db.send(new PutCommand({ TableName: vinCacheTable, Item: item }));
    return true;
  } catch (e) {
    handleDynamoError("put", e);
    return false;
  }
}

export async function getWmi(wmi: string) {
  if (dynamoDisabled) return null;
  try {
    var res = await db.send(new GetCommand({ TableName: wmiTable, Key: { wmi: wmi } }));
    return res.Item || null;
  } catch (e) {
    handleDynamoError("wmi get", e);
    return null;
  }
}

export async function putWmi(item: Record<string, any>) {
  if (dynamoDisabled) return false;
  try {
    await db.send(new PutCommand({ TableName: wmiTable, Item: item }));
    return true;
  } catch (e) {
    handleDynamoError("wmi put", e);
    return false;
  }
}
