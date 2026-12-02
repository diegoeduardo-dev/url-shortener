
# 🔗 URL Shortener - Node.js + TypeScript + MongoDB

A simple URL shortening service with 7-day expiration, built with Node.js, Express, MongoDB, and TypeScript.

## API Documentation

#### Redirect the user to the original site (browser only)

```bash
  GET /:shortUrl
```

Use the shortened URL directly in the browser’s address bar to redirect to the original site.

Example: yourdomain.com/abcdef

#### Generate a shortened URL

```bash
  POST /shortenUrl
```

| Body  | Type     | Description                                |
|:------|:---------|:-------------------------------------------|
| `url` | `string` | **Required**. The URL you want to shorten  |

Shortens the desired URL. Send the `url` as JSON in the request body.

Example:

```bash
curl -X POST yourdomain.com/shortenUrl \
  -H "Content-Type: application/json" \
  -d '{"url": "https://google.com"}'
```

Response:

```json
{
  "shortUrl": "abcdef",
  "link": "yourdomain.com/abcdef"
}
```




## Environment Variables

To run this project, you need to add the following environment variables to your .env file:

`PORT`
`MongoConnectionURI`
`MongoDatabaseName`
`MongoCollection`

## Running with Docker

```bash
docker compose up --build
```

The API will be available at `http://localhost:3000`. To stop it:

```bash
docker compose down
```


