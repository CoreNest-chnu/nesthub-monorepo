// Creates the DynamoDB table if it is missing; the same definition as in
// scripts/deploy.sh (lab 8). Run once by docker compose before the instances.
import {
  CreateTableCommand,
  DynamoDBClient,
  ResourceInUseException,
  waitUntilTableExists,
} from '@aws-sdk/client-dynamodb'

const TableName = process.env.TABLE_NAME ?? 'nesthub-reviews'
const client = new DynamoDBClient({})

try {
  await client.send(
    new CreateTableCommand({
      TableName,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        { AttributeName: 'id', AttributeType: 'S' },
        { AttributeName: 'productId', AttributeType: 'S' },
      ],
      KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
      GlobalSecondaryIndexes: [
        {
          IndexName: 'productId-index',
          KeySchema: [{ AttributeName: 'productId', KeyType: 'HASH' }],
          Projection: { ProjectionType: 'ALL' },
        },
      ],
    }),
  )
  console.log(`table ${TableName} created`)
} catch (err) {
  if (!(err instanceof ResourceInUseException)) throw err
  console.log(`table ${TableName} exists`)
}
await waitUntilTableExists({ client, maxWaitTime: 30 }, { TableName })
