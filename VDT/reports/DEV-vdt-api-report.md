# VDT API test report

- Result: FAIL
- Environment: dev
- Started: 2026-12-09T06:04:34.788Z
- Finished: 2026-12-09T06:04:43.663Z
- API calls: 8
- Passed calls: 7
- Failed calls: 1
- Failed at: Transfer VDT (POST /public-api/v1/vdt/transfer) returned 400

Client secrets and access tokens are redacted.

## Summary

| # | Step | Method | Endpoint | Result | Status | Time |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Generate token | POST | `/public-api/v1/auth/token` | PASS | 201 | 1766 ms |
| 2 | List VDT registries | GET | `/public-api/v1/registries/list` | PASS | 200 | 410 ms |
| 3 | Get registry | GET | `/public-api/v1/registries/bf2f5434-256a-4acb-92a3-6bdcc88a0a1c` | PASS | 200 | 380 ms |
| 4 | Create primary VDT | POST | `/public-api/v1/vdt` | PASS | 201 | 3658 ms |
| 5 | List VDTs | GET | `/public-api/v1/vdt/list/bf2f5434-256a-4acb-92a3-6bdcc88a0a1c` | PASS | 200 | 366 ms |
| 6 | Search VDT | POST | `/public-api/v1/vdt/search` | PASS | 200 | 500 ms |
| 7 | Get primary VDT | GET | `/public-api/v1/vdt/ccd8120f-4f23-45ec-bd81-aa17901e4b27` | PASS | 200 | 1347 ms |
| 8 | Transfer VDT | POST | `/public-api/v1/vdt/transfer` | FAIL | 400 | 359 ms |

## 1. Generate token

- Result: PASS
- Method: `POST`
- URL: `https://develop-api.chainit.online/public-api/v1/auth/token`
- Status: 201
- Time: 1766 ms
- Authorization: None

### Request body

```json
{
  "orgId": "92212070-fe3d-434e-9076-94fe2280fc26",
  "clientId": "bab7c91d13e20f6a4b1df2bf414be1264c62390e6a27d16997d4620f9d4db510",
  "clientSecret": "[redacted]",
  "scopes": [
    "vdt.read",
    "vdt.write",
    "vdt.burn",
    "vdt.transfer"
  ]
}
```

### Response body

```json
{
  "status": 201,
  "success": true,
  "message": "Access token generated successfully",
  "data": {
    "access_token": "[redacted]",
    "token_type": "Bearer",
    "expires_in": 86400
  },
  "metadata": {
    "requestId": "405993012843524097",
    "timestamp": "2026-12-09T06:04:37.741Z"
  },
  "details": {
    "hint": "Used for POST requests when a new entity is created."
  }
}
```

## 2. List VDT registries

- Result: PASS
- Method: `GET`
- URL: `https://develop-api.chainit.online/public-api/v1/registries/list`
- Status: 200
- Time: 410 ms
- Authorization: Bearer [redacted]

### Request body

```json
No body
```

### Response body

```json
{
  "status": 200,
  "success": true,
  "message": "Registries fetched successfully.",
  "data": {
    "items": [
      {
        "id": "bf2f5434-256a-4acb-92a3-6bdcc88a0a1c",
        "isDataVdt": false,
        "slug": "PRM-XESIC3BV",
        "createdAt": "2026-11-20T13:30:11.182Z",
        "updatedAt": "2026-11-20T13:30:11.182Z",
        "type": "CUSTOM",
        "status": "ACTIVE",
        "version": {
          "id": "5e397903-e691-472a-a915-03be776f010e",
          "name": "VDT axcw",
          "description": "Registry axcw for VDT tests",
          "isTransferable": true,
          "isBurnable": true,
          "status": 1,
          "createdAt": "2026-11-20T13:30:11.182Z",
          "updatedAt": "2026-11-20T13:30:11.182Z",
          "number": 1,
          "label": "v1"
        }
      },
      {
        "id": "abdc54a9-c3a4-4b8d-8aad-4ca126fc0de4",
        "isDataVdt": false,
        "slug": "PRM-XESHDNHE",
        "createdAt": "2026-11-20T13:13:01.420Z",
        "updatedAt": "2026-11-20T13:13:01.420Z",
        "type": "CUSTOM",
        "status": "ACTIVE",
        "version": {
          "id": "c5e24e37-752b-4034-a501-07420cbc07a9",
          "name": "VDT xkeg",
          "description": "Registry xkeg for VDT tests",
          "isTransferable": true,
          "isBurnable": true,
          "status": 1,
          "createdAt": "2026-11-20T13:13:01.420Z",
          "updatedAt": "2026-11-20T13:13:01.420Z",
          "number": 1,
          "label": "v1"
        }
      },
      {
        "id": "6312bbb3-32dd-4dfe-9567-55dfa1f930ab",
        "isDataVdt": false,
        "slug": "PRM-XCUMFNMS",
        "createdAt": "2026-10-27T12:48:35.052Z",
        "updatedAt": "2026-10-27T12:48:35.052Z",
        "type": "CUSTOM",
        "status": "ACTIVE",
        "version": {
          "id": "283fed8b-8166-469c-b728-0a26f87d2b7a",
          "name": "VDT rwpb",
          "description": "Registry rwpb for VDT tests",
          "isTransferable": true,
          "isBurnable": true,
          "status": 1,
          "createdAt": "2026-10-27T12:48:35.052Z",
          "updatedAt": "2026-10-27T12:48:35.052Z",
          "number": 1,
          "label": "v1"
        }
      },
      {
        "id": "003fc68f-d742-4d38-87c2-88db40e7c541",
        "isDataVdt": false,
        "slug": "PRM-XCULNVV6",
        "createdAt": "2026-10-27T12:35:37.846Z",
        "updatedAt": "2026-10-27T12:35:37.846Z",
        "type": "CUSTOM",
        "status": "ACTIVE",
        "version": {
          "id": "4bf338b2-eb8d-497e-a5df-e79d0d1fe453",
          "name": "NEw VDT TTT",
          "description": "helo",
          "isTransferable": true,
          "isBurnable": true,
          "status": 1,
          "createdAt": "2026-10-27T12:35:37.846Z",
          "updatedAt": "2026-10-27T12:35:37.846Z",
          "number": 1,
          "label": "v1"
        }
      },
      {
        "id": "6c767af0-eb0d-43a5-a45e-a70aec9ff746",
        "isDataVdt": false,
        "slug": "PRM-CJ3UKMKB",
        "createdAt": "2026-10-27T12:32:26.091Z",
        "updatedAt": "2026-10-27T12:32:26.091Z",
        "type": "CUSTOM",
        "status": "ACTIVE",
        "version": {
          "id": "d6c8002a-6e96-4e67-8631-d556d04eb2bd",
          "name": "VDT 7jw8",
          "description": "Registry 7jw8 for VDT tests",
          "isTransferable": true,
          "isBurnable": true,
          "status": 1,
          "createdAt": "2026-10-27T12:32:26.091Z",
          "updatedAt": "2026-10-27T12:32:26.091Z",
          "number": 1,
          "label": "v1"
        }
      },
      {
        "id": "31b1d7c2-97fc-4033-a63b-15d7da1db4d7",
        "isDataVdt": false,
        "slug": "PRM-XCUK2RZA",
        "createdAt": "2026-10-27T12:25:10.507Z",
        "updatedAt": "2026-10-27T12:25:10.507Z",
        "type": "CUSTOM",
        "status": "ACTIVE",
        "version": {
          "id": "ee810801-9f7e-448f-9579-984cb5f7b688",
          "name": "VDT hyjk",
          "description": "Registry hyjk for VDT tests",
          "isTransferable": true,
          "isBurnable": true,
          "status": 1,
          "createdAt": "2026-10-27T12:25:10.507Z",
          "updatedAt": "2026-10-27T12:25:10.507Z",
          "number": 1,
          "label": "v1"
        }
      },
      {
        "id": "dcf5f52c-5fac-4483-9c3f-15ac6f8be2f5",
        "isDataVdt": false,
        "slug": "PRM-W3PEM3UE",
        "createdAt": "2026-07-30T12:06:45.383Z",
        "updatedAt": "2026-07-30T12:06:45.383Z",
        "type": "CUSTOM",
        "status": "ACTIVE",
        "version": {
          "id": "73c5999e-8b2b-4fe0-821a-3264e7342249",
          "name": "qqwe",
          "description": "",
          "isTransferable": true,
          "isBurnable": true,
          "status": 1,
          "createdAt": "2026-07-30T12:06:45.383Z",
          "updatedAt": "2026-07-30T12:06:45.383Z",
          "number": 1,
          "label": "v1"
        }
      }
    ],
    "totalCount": 7,
    "totalPages": 1
  },
  "metadata": {
    "requestId": "405993016213381121",
    "timestamp": "2026-12-09T06:04:38.163Z"
  },
  "details": {
    "hint": "Standard response for successful GET, PUT, PATCH, or DELETE requests."
  }
}
```

## 3. Get registry

- Result: PASS
- Method: `GET`
- URL: `https://develop-api.chainit.online/public-api/v1/registries/bf2f5434-256a-4acb-92a3-6bdcc88a0a1c`
- Status: 200
- Time: 380 ms
- Authorization: Bearer [redacted]

### Request body

```json
No body
```

### Response body

```json
{
  "status": 200,
  "success": true,
  "message": "Registry fetched successfully.",
  "data": {
    "id": "bf2f5434-256a-4acb-92a3-6bdcc88a0a1c",
    "isDataVdt": false,
    "slug": "PRM-XESIC3BV",
    "createdAt": "2026-11-20T13:30:11.182Z",
    "updatedAt": "2026-11-20T13:30:11.182Z",
    "type": "CUSTOM",
    "status": "ACTIVE",
    "version": {
      "id": "5e397903-e691-472a-a915-03be776f010e",
      "name": "VDT axcw",
      "description": "Registry axcw for VDT tests",
      "isTransferable": true,
      "isBurnable": true,
      "status": 1,
      "createdAt": "2026-11-20T13:30:11.182Z",
      "updatedAt": "2026-11-20T13:30:11.182Z",
      "attributes": [
        {
          "id": "329fc0a4-d5d1-486b-ae4a-9a18cd9dd6dc",
          "parentId": null,
          "name": "name_axcw",
          "description": "Name axcw",
          "dataType": "string",
          "fieldType": "string",
          "type": "CUSTOM",
          "section": "WHAT",
          "slug": "vdt_axcw_what_nameaxcw",
          "isPublic": true,
          "isShareable": false,
          "dropdownOptions": [],
          "isRequired": false,
          "isSearchable": true
        },
        {
          "id": "5274505f-1c98-49cd-ad99-f6dcd68f3c9c",
          "parentId": null,
          "name": "DVDT Reference",
          "description": "",
          "dataType": "string",
          "fieldType": "text",
          "type": "REFERENCE",
          "section": "DEVICE",
          "slug": "vdt_axcw_device_dvdt_reference",
          "isPublic": true,
          "isShareable": true,
          "dropdownOptions": [],
          "isRequired": true,
          "isSearchable": false
        },
        {
          "id": "612ddde2-ed5d-4481-a992-4214cb55e88a",
          "parentId": null,
          "name": "phone_axcw",
          "description": "Phone axcw",
          "dataType": "number",
          "fieldType": "number",
          "type": "CUSTOM",
          "section": "WHAT",
          "slug": "vdt_axcw_what_phoneaxcw",
          "isPublic": true,
          "isShareable": false,
          "dropdownOptions": [],
          "isRequired": false,
          "isSearchable": true
        },
        {
          "id": "85c4d1f4-e893-41cd-8ff0-1daf82438f20",
          "parentId": null,
          "name": "date_axcw",
          "description": "Date axcw",
          "dataType": "date",
          "fieldType": "date",
          "type": "CUSTOM",
          "section": "WHAT",
          "slug": "vdt_axcw_what_dateaxcw",
          "isPublic": true,
          "isShareable": false,
          "dropdownOptions": [],
          "isRequired": false,
          "isSearchable": true
        },
        {
          "id": "bc61bf76-c34d-4220-9410-53c6f5d27505",
          "parentId": null,
          "name": "IVDT Reference",
          "description": "",
          "dataType": "string",
          "fieldType": "text",
          "type": "REFERENCE",
          "section": "WHO",
          "slug": "vdt_axcw_who_ivdt_reference",
          "isPublic": true,
          "isShareable": true,
          "dropdownOptions": [],
          "isRequired": false,
          "isSearchable": false
        },
        {
          "id": "c73f4702-fb73-424b-be88-e6d0965b357c",
          "parentId": null,
          "name": "OVDT Reference",
          "description": "",
          "dataType": "string",
          "fieldType": "text",
          "type": "REFERENCE",
          "section": "WHO",
          "slug": "vdt_axcw_who_ovdt_reference",
          "isPublic": true,
          "isShareable": true,
          "dropdownOptions": [],
          "isRequired": true,
          "isSearchable": false
        }
      ],
      "number": 1,
      "label": "v1"
    }
  },
  "metadata": {
    "requestId": "405993017947992065",
    "timestamp": "2026-12-09T06:04:38.546Z"
  },
  "details": {
    "hint": "Standard response for successful GET, PUT, PATCH, or DELETE requests."
  }
}
```

## 4. Create primary VDT

- Result: PASS
- Method: `POST`
- URL: `https://develop-api.chainit.online/public-api/v1/vdt`
- Status: 201
- Time: 3658 ms
- Authorization: Bearer [redacted]

### Request body

```json
{
  "registryId": "bf2f5434-256a-4acb-92a3-6bdcc88a0a1c",
  "attributesData": {
    "vdt_axcw_what_nameaxcw": "name_oeig_rm7wkd"
  },
  "options": {
    "mint": true
  }
}
```

### Response body

```json
{
  "status": 201,
  "success": true,
  "message": "Primary VDT created successfully.",
  "data": {
    "id": "6672a2c5-e2ca-4743-b05f-a0f36ad5e999",
    "entityId": "ccd8120f-4f23-45ec-bd81-aa17901e4b27",
    "sequenceId": "CPVDT-AAAAAAET",
    "qrCodeId": "b8388c47-3408-4081-8343-536222f05ae6",
    "isActive": true,
    "recordType": "LEDGER",
    "createdAt": "2026-12-09T06:04:40.505Z",
    "updatedAt": "2026-12-09T06:04:40.505Z",
    "expiredAt": null,
    "registryId": "bf2f5434-256a-4acb-92a3-6bdcc88a0a1c",
    "registryVersionId": "5e397903-e691-472a-a915-03be776f010e",
    "vdtType": "CUSTOM_PVDT",
    "attachmentUrl": "https://bit-ledger-develop.s3.us-east-1.amazonaws.com/encrypted-ledgers/cad98b18-1101-47c1-b15a-f6d48eef52f4.enc?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Credential=ASIAR3FJE5EFVOOUZZ3A%2F20261209%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261209T060440Z&X-Amz-Expires=604800&X-Amz-Security-Token=IQoJb3JpZ2luX2VjECYaCXVzLWVhc3QtMSJHMEUCIQCB5FY2uXwjuDYd7aj0RZ6koRIX3POTLRHS65X9lGSiKAIga2nFgaJcZOOesNacH2ZFjY8vhLGC9E0HsFLFzm3M0PoqoAUI7%2F%2F%2F%2F%2F%2F%2F%2F%2F%2F%2FARABGgwxMjcwNTYyNzU3MjMiDBtfzyNKRKdj8%2F9l3ir0BJkiC4CNfDK3d9X9tef7AbA6emq4LyUS6iBTXrVwxFf1VIJXqi%2BYN4775aEeerX8vXAwqDeo6mt9lMmG3v5G5poTa1l7A3w%2BRJvSkZYO4idXFq9Kz0sIQk0tvUeyP4ziNudvmMiF3MnYjTyBPC4%2Bu39hdd%2BxQbpBYKl2mE63Bv%2BMFeO4g9Uc6qqsqX8G5H8AF7nXeRFbeHg95%2BsmmH3z100UwHoHoSlqsuxPVntOK7zuMeCpHezd5QycZR9l28475%2FINlb0CW8OJtyGrL0NMF5rK9mqmTYDjzhw6FDAXvBwuCTvcsiIPDX83HvpAMtxur8b2Q7p2k4q8C3AQdrouvxPAVSgV5S0EwdYBUBmv9t3vrhJOwL4uOKzLyBCP5QkrJ6uhdzCTvWM9jo7LUw90Qi2TUa5Eh88AZV3o8LE2drVJYPORdUOpZxJXzhM6btk46qg%2FA9I0%2FX3bIxQn7UZ5VxS6wh2OYuCVH3r%2Fqsj0onQcZrafg7u1LoVwA7IdvFCkxGdi3lc1R9JXFgCkCQhk7J3RX5SWNlWhsKtIDgbNcVKzkTBmedjGxMMZBM%2BDMVQCux1V7LufSCx9KrFZtPnbaRgVz2WL%2BwKNg4DuUatxbGhNfD%2Fd538ndiFM4EwZgPpZxNZa2XhyQtIoakE5x6din4MBN70SFH8ds9J0pleztchwtJSkPQ2bsX9lSumoDRV0qkZngArny88JiYNjgE7rL4tNS90H6nfBcaf1asbAc%2F6%2B9eqfuvyDN0KvWOLI4jD7X%2BKL%2BBk50QZRdqYI%2Fis9TGmjhWHqDeZqA3oAIfI2mBQF20dbzksOunupLUf0ZUD84bNdQ0Ywqtrj2AY6mQFZO%2F%2BGem2lqfCEXEcisUGMlcGmqObsXnY9On1uYBJtPcXNtVm7oDlStntlymm6srMqXd2nknKAlTXW2mBKn67%2Bw0PpbuvRpG3cnq%2BJ5QrCMME0Nz%2Br9H3Lh3saO4wFlPWIIR7RJeo%2F%2FpBK9GICueBcgvsYl6%2BZC%2FEl%2F%2B1UnMl4VI%2BwOeEHaHyQ7sdMc4nkGuggSkif5Bs1Q1k%3D&X-Amz-Signature=d6e9d42389e71c73cf9d72a51887dc16a232892db74b1d7051423c4b0208e3e0&X-Amz-SignedHeaders=host&x-amz-checksum-mode=ENABLED&x-id=GetObject"
  },
  "metadata": {
    "requestId": "405993019571187713",
    "timestamp": "2026-12-09T06:04:42.224Z"
  },
  "details": {
    "hint": "Used for POST requests when a new entity is created."
  }
}
```

## 5. List VDTs

- Result: PASS
- Method: `GET`
- URL: `https://develop-api.chainit.online/public-api/v1/vdt/list/bf2f5434-256a-4acb-92a3-6bdcc88a0a1c`
- Status: 200
- Time: 366 ms
- Authorization: Bearer [redacted]

### Request body

```json
No body
```

### Response body

```json
{
  "status": 200,
  "success": true,
  "message": "Primary VDTs listed successfully.",
  "data": {
    "items": [
      {
        "id": "6672a2c5-e2ca-4743-b05f-a0f36ad5e999",
        "entityId": "ccd8120f-4f23-45ec-bd81-aa17901e4b27",
        "sequenceId": "CPVDT-AAAAAAET",
        "qrCodeId": "b8388c47-3408-4081-8343-536222f05ae6",
        "isActive": true,
        "recordType": "LEDGER",
        "createdAt": "2026-12-09T06:04:40.505Z",
        "updatedAt": "2026-12-09T06:04:40.505Z",
        "expiredAt": null,
        "registryId": "bf2f5434-256a-4acb-92a3-6bdcc88a0a1c",
        "registryVersionId": "5e397903-e691-472a-a915-03be776f010e",
        "vdtType": "CUSTOM_PVDT"
      }
    ],
    "totalCount": 1,
    "page": 1,
    "perPage": 20,
    "totalPages": 1
  },
  "metadata": {
    "requestId": "405993034947506177",
    "timestamp": "2026-12-09T06:04:42.580Z"
  },
  "details": {
    "hint": "Standard response for successful GET, PUT, PATCH, or DELETE requests."
  }
}
```

## 6. Search VDT

- Result: PASS
- Method: `POST`
- URL: `https://develop-api.chainit.online/public-api/v1/vdt/search`
- Status: 200
- Time: 500 ms
- Authorization: Bearer [redacted]

### Request body

```json
{
  "$page": 1,
  "$perPage": 10,
  "$orderBy": "createdAt",
  "$order": "desc",
  "registryId": "bf2f5434-256a-4acb-92a3-6bdcc88a0a1c",
  "filters": [
    {
      "attributeSlug": "vdt_axcw_what_nameaxcw",
      "value": "name_oeig_rm7wkd"
    }
  ]
}
```

### Response body

```json
{
  "status": 200,
  "success": true,
  "message": "Primary VDTs searched successfully.",
  "data": {
    "items": [
      {
        "id": "6672a2c5-e2ca-4743-b05f-a0f36ad5e999",
        "entityId": "ccd8120f-4f23-45ec-bd81-aa17901e4b27",
        "sequenceId": "CPVDT-AAAAAAET",
        "qrCodeId": "b8388c47-3408-4081-8343-536222f05ae6",
        "isActive": true,
        "recordType": "LEDGER",
        "createdAt": "2026-12-09T06:04:40.505Z",
        "updatedAt": "2026-12-09T06:04:40.505Z",
        "expiredAt": null,
        "registryId": "bf2f5434-256a-4acb-92a3-6bdcc88a0a1c",
        "registryVersionId": "5e397903-e691-472a-a915-03be776f010e",
        "vdtType": "CUSTOM_PVDT"
      }
    ],
    "totalCount": 1,
    "page": 1,
    "perPage": 10,
    "totalPages": 1
  },
  "metadata": {
    "requestId": "405993036541341697",
    "timestamp": "2026-12-09T06:04:43.107Z"
  },
  "details": {
    "hint": "Standard response for successful GET, PUT, PATCH, or DELETE requests."
  }
}
```

## 7. Get primary VDT

- Result: PASS
- Method: `GET`
- URL: `https://develop-api.chainit.online/public-api/v1/vdt/ccd8120f-4f23-45ec-bd81-aa17901e4b27`
- Status: 200
- Time: 1347 ms
- Authorization: Bearer [redacted]

### Request body

```json
No body
```

### Response body

```json
{
  "status": 200,
  "success": true,
  "message": "Primary VDT fetched successfully.",
  "data": {
    "who": [
      {
        "type": "REFERENCE",
        "label": "IVDT Reference",
        "slug": "vdt_axcw_who_ivdt_reference",
        "a_id": "bc61bf76-c34d-4220-9410-53c6f5d27505",
        "referenceType": "MAIN",
        "attributes": {
          "who": [],
          "what": [],
          "when": [],
          "where": [],
          "device": []
        }
      },
      {
        "type": "REFERENCE",
        "label": "OVDT Reference",
        "slug": "vdt_axcw_who_ovdt_reference",
        "a_id": "c73f4702-fb73-424b-be88-e6d0965b357c",
        "referenceType": "MAIN",
        "entityId": "92212070-fe3d-434e-9076-94fe2280fc26",
        "entityType": "OVDT",
        "attributes": {
          "who": [],
          "what": [
            {
              "type": "STRING",
              "label": "Registered Business Name",
              "a_id": "0ea4c767-c01a-4de8-a658-cc29d5874f2c",
              "value": "OceanCare Research Institute",
              "slug": "ovdt_what_registered_business_name",
              "ui_group": null,
              "order": 55,
              "metadata": [
                {
                  "relatedAttributeId": "0fea1246-acd8-4a4f-b05d-ac377b2f1ae8",
                  "type": "BADGE",
                  "label": {
                    "falsy": "SOS Unverified",
                    "truthy": "SOS Verified"
                  },
                  "value": true,
                  "slug": "ovdt_what_registered_business_name_sos_verified"
                }
              ],
              "section": "what"
            },
            {
              "type": "DATE",
              "label": "Registered Formation Date",
              "a_id": "3929c082-f5e5-4e38-85ab-39fcf1aa07dc",
              "value": "2020-02-24",
              "slug": "ovdt_what_registered_formation_date",
              "ui_group": null,
              "order": 14,
              "metadata": [
                {
                  "relatedAttributeId": "4729f7f0-8274-49a9-895e-b5c3ad7de9bf",
                  "type": "BADGE",
                  "label": {
                    "falsy": "SOS Unverified",
                    "truthy": "SOS Verified"
                  },
                  "value": true,
                  "slug": "ovdt_what_registered_formation_date_sos_verified"
                }
              ],
              "section": "what"
            }
          ],
          "when": [
            {
              "type": "STRING",
              "label": "Blockchain",
              "a_id": "1d890ca8-0594-4dc9-8b6e-d16145085df6",
              "value": "polygon",
              "slug": "ovdt_when_blockchain",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Transaction Hash",
              "a_id": "25d7cdee-a5a3-4ed6-8800-2b5baa438f94",
              "value": "0x9469790eb1e73d0c5b3d8e4cb8fc2f824a616d073f1fd5af1a347238ca57c270",
              "slug": "ovdt_when_transaction_hash",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Status",
              "a_id": "98709f66-0cad-4197-9e1c-3dbead54ee7f",
              "value": "MINTED",
              "slug": "ovdt_when_status",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Block",
              "a_id": "53ced3c2-534e-4998-98c9-bfc2d9d2faf8",
              "value": 49544075,
              "slug": "ovdt_when_block",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Token Type",
              "a_id": "ec77464b-af3b-4e96-852d-b9d04bfeb22a",
              "value": "ERC-721",
              "slug": "ovdt_when_token_type",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Last Appended",
              "a_id": "b031ecd5-aefd-478b-91d4-1901af4f218c",
              "value": "2026-10-07T09:48:38.310Z",
              "slug": "ovdt_when_last_appended",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "VDT Created At",
              "a_id": "2989c408-a08a-45a2-88e3-5a2655f33f6c",
              "value": "2026-05-14T07:53:38.319Z",
              "slug": "ovdt_when_vdt_created_at",
              "ui_group": null,
              "section": "when",
              "metadata": null
            }
          ],
          "where": [],
          "device": [],
          "qrCode": {
            "name": "9d0d5a3e-c2ba-46c8-bc2a-f550e5cba74e.png",
            "path": "snapshots/9d0d5a3e-c2ba-46c8-bc2a-f550e5cba74e.png",
            "versionId": "CcIJDca5I3g1Iynyuu18eq4ZcbC.EpEL",
            "data": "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"
          }
        }
      }
    ],
    "what": [
      {
        "a_id": "2fa5f127-70f0-4134-801e-c991a17dd0b6",
        "type": "STRING",
        "label": "VDT Schema Registry ID",
        "value": "bf2f5434-256a-4acb-92a3-6bdcc88a0a1c",
        "slug": "vdt_axcw_what_vdt_schema_registry_id",
        "ui_group": null,
        "order": null,
        "metadata": null
      },
      {
        "a_id": "42c7c27a-5560-4dd5-9264-73d15ca37035",
        "type": "STRING",
        "label": "VDT Schema Registry Version ID",
        "value": "5e397903-e691-472a-a915-03be776f010e",
        "slug": "vdt_axcw_what_vdt_schema_registry_version_id",
        "ui_group": null,
        "order": null,
        "metadata": null
      },
      {
        "a_id": "329fc0a4-d5d1-486b-ae4a-9a18cd9dd6dc",
        "type": "STRING",
        "label": "name_axcw",
        "value": "name_oeig_rm7wkd",
        "slug": "vdt_axcw_what_nameaxcw",
        "ui_group": null,
        "order": null,
        "metadata": null
      }
    ],
    "where": [
      {
        "a_id": "bc6248a1-330e-4437-92d9-9730e7c840d7",
        "type": "STRING",
        "label": "CDR",
        "value": 1,
        "slug": "vdt_axcw_where_cdr",
        "ui_group": null,
        "order": null,
        "metadata": null
      },
      {
        "a_id": "d678a7fd-6a77-4ae6-9e49-a462ac3695e9",
        "type": "STRING",
        "label": "CDR Description",
        "value": "Unverifed Personal Devices on Public Network",
        "slug": "vdt_axcw_where_cdr_description",
        "ui_group": null,
        "order": null,
        "metadata": null
      },
      {
        "a_id": "4bfa5507-e193-4ad2-84e3-f6bbcfc59452",
        "type": "STRING",
        "label": "IP Address",
        "value": null,
        "slug": "vdt_axcw_where_ip_address",
        "ui_group": null,
        "order": null,
        "metadata": null
      },
      {
        "a_id": "1cba43b2-cc98-464d-8006-855c5112b6c5",
        "type": "STRING",
        "label": "Primary VDT Creation Address",
        "value": null,
        "slug": "vdt_axcw_where_primary_vdt_creation_address",
        "ui_group": null,
        "order": null,
        "metadata": null
      },
      {
        "a_id": "47947542-0d9b-4d9c-80da-849bf586b777",
        "type": "STRING",
        "label": "Primary VDT Creation Coordinates",
        "value": {
          "latitude": 0,
          "longitude": 0
        },
        "slug": "vdt_axcw_where_primary_vdt_creation_coordinates",
        "ui_group": null,
        "order": null,
        "metadata": null
      }
    ],
    "when": [
      {
        "type": "STRING",
        "label": "Blockchain",
        "a_id": "bb498695-0540-40ff-a5a8-d82fb77aa9a3",
        "value": "polygon",
        "slug": "vdt_axcw_when_blockchain",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "Owner Wallet ID",
        "a_id": "fcede262-2ea8-44f1-bdee-df5a277be6a4",
        "value": "0x79afcb181670f8857676ba41402efd4706db15c6",
        "slug": "vdt_axcw_when_owner_wallet_id",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "POI",
        "a_id": "8eeb4aef-b0b1-41e3-a9c4-4d279016fbc6",
        "value": 1,
        "slug": "vdt_axcw_when_poi",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "Primary VDT Created Date",
        "a_id": "959f65b2-1508-4652-8d9e-923cebb1f4a5",
        "value": "2026-12-09",
        "slug": "vdt_axcw_when_primary_vdt_created_date",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "Primary VDT Created Time",
        "a_id": "b8e59346-0fe5-4119-a9cf-ba2c200dc094",
        "value": "06:04:40",
        "slug": "vdt_axcw_when_primary_vdt_created_time",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "Primary VDT Minted At",
        "a_id": "4aafa363-64ab-4487-9ce5-b5019c2b0a22",
        "value": null,
        "slug": "vdt_axcw_when_primary_vdt_minted_at",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "Primary VDT Minting Date",
        "a_id": "a1536eea-e4ee-4236-a2bf-2971e934f9ff",
        "value": null,
        "slug": "vdt_axcw_when_primary_vdt_minting_date",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "Primary VDT Minting Time",
        "a_id": "3ba7d980-f1c9-4dea-890f-5eb396f19481",
        "value": null,
        "slug": "vdt_axcw_when_primary_vdt_minting_time",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "Time to Complete",
        "a_id": "718dac60-1f19-4d2b-b6cb-cfd1b4c55596",
        "value": null,
        "slug": "vdt_axcw_when_time_to_complete",
        "ui_group": null,
        "section": "when",
        "metadata": null
      },
      {
        "type": "STRING",
        "label": "Token Type",
        "a_id": "d1c265eb-2de1-4c09-90ae-db2040dc48b4",
        "value": "ERC-721",
        "slug": "vdt_axcw_when_token_type",
        "ui_group": null,
        "section": "when",
        "metadata": null
      }
    ],
    "device": [
      {
        "type": "REFERENCE",
        "label": "DVDT Reference",
        "slug": "vdt_axcw_device_dvdt_reference",
        "a_id": "5274505f-1c98-49cd-ad99-f6dcd68f3c9c",
        "referenceType": "MAIN",
        "entityId": "1103dedc-e91c-4e9e-ba78-e5bff5a2e5fe",
        "entityType": "DVDT",
        "attributes": {
          "who": [
            {
              "type": "REFERENCE",
              "label": "Organization Reference",
              "slug": "vdt_axcw_who_organization_reference",
              "a_id": "c34bb484-66c3-4902-a7ff-b4bfb97abf08",
              "referenceType": "MAIN",
              "entityId": "92212070-fe3d-434e-9076-94fe2280fc26",
              "entityType": "OVDT",
              "attributes": {
                "who": [],
                "what": [],
                "when": [
                  {
                    "type": "STRING",
                    "label": "Blockchain",
                    "a_id": "1d890ca8-0594-4dc9-8b6e-d16145085df6",
                    "value": "polygon",
                    "slug": "ovdt_when_blockchain",
                    "ui_group": null,
                    "section": "when",
                    "metadata": null
                  },
                  {
                    "type": "STRING",
                    "label": "Transaction Hash",
                    "a_id": "25d7cdee-a5a3-4ed6-8800-2b5baa438f94",
                    "value": "0x9469790eb1e73d0c5b3d8e4cb8fc2f824a616d073f1fd5af1a347238ca57c270",
                    "slug": "ovdt_when_transaction_hash",
                    "ui_group": null,
                    "section": "when",
                    "metadata": null
                  },
                  {
                    "type": "STRING",
                    "label": "Status",
                    "a_id": "98709f66-0cad-4197-9e1c-3dbead54ee7f",
                    "value": "MINTED",
                    "slug": "ovdt_when_status",
                    "ui_group": null,
                    "section": "when",
                    "metadata": null
                  },
                  {
                    "type": "STRING",
                    "label": "Block",
                    "a_id": "53ced3c2-534e-4998-98c9-bfc2d9d2faf8",
                    "value": 49544075,
                    "slug": "ovdt_when_block",
                    "ui_group": null,
                    "section": "when",
                    "metadata": null
                  },
                  {
                    "type": "STRING",
                    "label": "Token Type",
                    "a_id": "ec77464b-af3b-4e96-852d-b9d04bfeb22a",
                    "value": "ERC-721",
                    "slug": "ovdt_when_token_type",
                    "ui_group": null,
                    "section": "when",
                    "metadata": null
                  },
                  {
                    "type": "STRING",
                    "label": "Last Appended",
                    "a_id": "b031ecd5-aefd-478b-91d4-1901af4f218c",
                    "value": "2026-10-07T09:48:38.310Z",
                    "slug": "ovdt_when_last_appended",
                    "ui_group": null,
                    "section": "when",
                    "metadata": null
                  },
                  {
                    "type": "STRING",
                    "label": "VDT Created At",
                    "a_id": "2989c408-a08a-45a2-88e3-5a2655f33f6c",
                    "value": "2026-05-14T07:53:38.319Z",
                    "slug": "ovdt_when_vdt_created_at",
                    "ui_group": null,
                    "section": "when",
                    "metadata": null
                  }
                ],
                "where": [],
                "device": [],
                "qrCode": {
                  "name": "9d0d5a3e-c2ba-46c8-bc2a-f550e5cba74e.png",
                  "path": "snapshots/9d0d5a3e-c2ba-46c8-bc2a-f550e5cba74e.png",
                  "versionId": "CcIJDca5I3g1Iynyuu18eq4ZcbC.EpEL",
                  "data": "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"
                }
              }
            }
          ],
          "what": [
            {
              "a_id": "ae0503c3-f1b7-47e4-8ba1-65ea89b95af5",
              "type": "STRING",
              "label": "Description",
              "slug": "dvdt_what_description",
              "ui_group": null,
              "order": null,
              "metadata": null
            },
            {
              "a_id": "3ad3b955-11f1-4234-9ee9-f085023baaf3",
              "type": "STRING",
              "label": "Wallet ID",
              "value": "0x79afcb181670f8857676ba41402efd4706db15c6",
              "slug": "dvdt_what_wallet_id",
              "ui_group": null,
              "order": null,
              "metadata": null
            }
          ],
          "when": [
            {
              "type": "STRING",
              "label": "Blockchain",
              "a_id": "d6525ddf-119a-47a8-9ebb-a8714ebf819e",
              "value": "polygon",
              "slug": "dvdt_when_blockchain",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "VDT Created At",
              "a_id": "b399235f-0e04-4c22-959d-bd5489ec61b0",
              "value": "2026-12-09T06:03:38.182Z",
              "slug": "dvdt_when_vdt_created_at",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Transaction Hash",
              "a_id": "8da85fd2-3820-4b4f-b383-28465c9e6b2f",
              "value": "0xbd9e7aa0ff409d4cf931fc204be925a33e6603d565573248fc31e5c0202d3b67",
              "slug": "dvdt_when_transaction_hash",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Status",
              "a_id": "f46288b6-48f3-4a92-bb34-25f7ed0ac659",
              "value": "MINTED",
              "slug": "dvdt_when_status",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Block",
              "a_id": "e734f401-db12-4f2d-84c4-2ed13f8e71ba",
              "value": 54973389,
              "slug": "dvdt_when_block",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Last Appended",
              "a_id": "c717e2f7-10ea-4825-8aef-790194547b99",
              "value": "2026-12-09T06:03:38.182Z",
              "slug": "dvdt_when_last_appended",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Owner Wallet ID",
              "a_id": "16281f31-53b2-47f6-9049-ebf831733737",
              "value": null,
              "slug": "dvdt_when_owner_wallet_id",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "Token Type",
              "a_id": "b378f790-a8cc-48b8-9e33-51b6bf32e8bf",
              "value": "ERC-721",
              "slug": "dvdt_when_token_type",
              "ui_group": null,
              "section": "when",
              "metadata": null
            },
            {
              "type": "STRING",
              "label": "POI",
              "a_id": "71c5044c-ef2b-40af-8204-0ec77cd40a95",
              "value": 1,
              "slug": "dvdt_when_poi",
              "ui_group": null,
              "section": "when",
              "metadata": null
            }
          ],
          "where": [],
          "device": [],
          "qrCode": {
            "name": "482b0da3-0f60-4ead-aa7d-e24c8055711d.png",
            "path": "snapshots/482b0da3-0f60-4ead-aa7d-e24c8055711d.png",
            "versionId": "eVUr.0idhB_Wb0m3n.UYqtt.GN.3OGJz",
            "data": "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P+1a/sl06dKld//7cg85b9hw+aLSWoc/sVtfv5QShJQNTcywWLX3umkvXrzYbCzMm8Bi1V599dVaXl6+7L9dunSpTp3y4DNrQ2CxKnv27KmlpaW6//77/yeYlpaW6sEHH6wXX3yxduzYsW5jZD7UYbEqi4uL9eSTT9YDDzxQL7/8ct111111zz331LFjx+rpp5+uJ554ou644466++6713uozMCa12HN/Uf3ISnHPmTMeXn++efrqaeeqscff7z27t37bmAtLS3VvffeW4cPH65Dhw5d9rVz+NF97jVTPbXpFlhrKOXYh4w9L+fOnavHHnusjh07VsePH69Dhw7V4cOH68iRI3Xttdf+39f19AXraSxjzeEYhnRT6d76afghKTdST5/3Hy+88MK7gXXw4MFVvVdXX5SO/ucwVk/ncyyBtYaf19NYejr2sXr6ggmsPlglBGIILCCGwAJiCCwghsACYjTt1jCkdRO0seaw+jYk5XxOoad6uJ7G0hMzLCCGwAJiCCwghsACYggsIIbAAmI0beA3xbJ464eDpzBFqcSV/GDt2LH0dH+2/ryUPRLNsIAYAguIIbCAGAILiCGwgBgCC4jRdNecIT11M+hp15UppPQnn8MOMD11L2lNWQNwRRNYQAyBBcQQWEAMgQXEEFhAjKbdGsZqvbw9Vk+lGWONPWcppSA9XaOUzgo9lUqYYQExBBYQQ2ABMQQWEENgATEEFhCjm00oplg6TXkyf6zWS9g9lScMmUPJyhT3bk8lHWOZYQExBBYQQ2ABMQQWEENgATEEFhBjzTehmEJPmxHMvVRiyBzKIXoqPZnCFPdnTyUrZlhADIEFxBBYQAyBBcQQWEAMgQXE6GYTip6WxVsvfffUWaGn8zKHTRpalxlMUUrQU+WTGRYQQ2ABMQQWEENgATEEFhBDYAEx1rxbQ0/dDOawRD9W640YeipLGaunTgdT6Kk8YSwzLCCGwAJiCCwghsACYggsIIbAAmJEbELRk5Sl75420uhJT909UjYt6emeMMMCYggsIIbAAmIILCCGwAJiCCwgxppvQtHT0+ljDS3jtm7y39MydevNHcaOpbUprl9PpSc9lW2YYQExBBYQQ2ABMQQWEENgATEEFhBjzcsahvT01PcUy+Ktl/172kij9fJ9T+elp9KTse/ZU5nIEDMsIIbAAmIILCCGwAJiCCwghsACYjQtaxiSsjTcugQh5Wn/1l0XUq5D6/ec4vN6KocwwwJiCCwghsACYggsIIbAAmIILCBGN2UNc5Cy2UJPXSXGnpeeltpTxjJkaJw9dXIwwwJiCCwghsACYggsIIbAAmIILCCGsoZG5rC83bp0obWeyhOGXMkbVJhhATEEFhBDYAExBBYQQ2ABMQQWEKObsgZL3x/884b01Dmi9XlJWaJvvVnGHDpjmGEBMQQWEENgATEEFhBDYAExBBYQo2lZQ09LymO1LhcYe85abyYxdiw9aX1eenpdyjUywwJiCCwghsACYggsIIbAAmIILCDGwkrKeiZwxTPDAmIILCCGwAJiCCwghsACYggsIIbAAmIILCCGwAJiCCwghsACYggsIIbAAmIILCCGwAJiCCwghsACYggsIIbAAmIILCDGvwByGUG9cDjW6wAAAABJRU5ErkJggg=="
          }
        }
      }
    ],
    "qrCode": {
      "name": "d080778d-6c9b-46c0-bf8f-be62f6dbbc98.png",
      "path": "snapshots/d080778d-6c9b-46c0-bf8f-be62f6dbbc98.png",
      "versionId": "JCFGvHx_TWI0epkgw4nXZTueNPePZX9d",
      "data": "iVBORw0KGgoAAAANSUhEUgAAASwAAAEsCAYAAAB5fY51AAAABmJLR0QA/wD/AP+gvaeTAAALTElEQVR4nO3dza8ddR3H8e+hrX2CQh8sUhBTjURKfEowRqKNJRoTjEVWbstfwMJdVzeBEMKSHStYsAeTsrFKIiToQk2rUYKxqFcDyENbLFgqvb0uUBLjZYA5Z+b+PtPXa0Vy0zlz5pz7znDnO7+Zra6urhZAgCvWewcAPizBAmIIFhBDsIAYggXEECwghmABMQQLiCFYQAzBAmIIFhBDsIAYggXEECwghmABMQQLiCFYQAzBAmIIFhBj46I3OJvNFr3J0XUtcz/2+xtiX1p6f315D+0b4nERzrCAGIIFxBAsIIZgATEEC4ghWECMhY81dBniMmdfKeMJXT8be+RhCCmfQ99tDuFy/j1yhgXEECwghmABMQQLiCFYQAzBAmKMOtbQZYjLo0Nc/h1iPGGI1+v73lva5hDHM2V0oa+U36O+nGEBMQQLiCFYQAzBAmIIFhBDsIAYzYw1pBjiEn3fy8Zjv16XlFUlUo4La3OGBcQQLCCGYAExBAuIIVhADMECYhhraMDYIwFTH7HoMsQ4xBCvx9qcYQExBAuIIVhADMECYggWEEOwgBjNjDWkXP4d4rL/EIYYh+gy9sMrurS0ksPYIx0pv0d9OcMCYggWEEOwgBiCBcQQLCCGYAExRh1rGOJy+tjGfghFyr/rK2WlipZWnJjC71FfzrCAGIIFxBAsIIZgATEEC4ghWECM2erUb+9uhIcYrK2lcYEuKfs5dc6wgBiCBcQQLCCGYAExBAuIIVhAjIWv1pBy+XeIMYOx76JvaWWFLlP43IeQ8uCOlj53Z1hADMECYggWEEOwgBiCBcQQLCDGwldraGmR/7EfcNDSyEOXlJEHn9/axh556MtYA3BZEywghmABMQQLiCFYQAzBAmIsfLWGvlq6TG2MYrH70qWlcYGWvhNjS/n8nGEBMQQLiCFYQAzBAmIIFhBDsIAYo67W0JKWLim3pKURi7HHNlLew+X83XWGBcQQLCCGYAExBAuIIVhADMECYix8tYapr5DQZervfervr68hxgym8PkNwRkWEEOwgBiCBcQQLCCGYAExBAuIsfCxhr6XXFu6LN53m11aeg9dhtjmEGMGKdscQksrQIz9/XSGBcQQLCCGYAExBAuIIVhADMECYix8rGEIQ9y1P/XL4i3tS0t3+3dpaQxmiG229J3oyxkWEEOwgBiCBcQQLCCGYAExBAuI0cxYwxDjCWOvPJByx/sQDyOYwgMqWvr8WhqxaGksxRkWEEOwgBiCBcQQLCCGYAExBAuIMVtt6ZrliFq6LD62lPeQsrpAypjBEMdz7O+LMywghmABMQQLiCFYQAzBAmI0c/Mz0/DXf/yu3nrnTG3bdHXduOPz6707TMzCxxqmfpf5FO7MH+K4XFj5Zz3/+rO1ddOOevHc87Xvypvq/MVzddOur9WWjdsXvp8tjQTY5nicYTG35Td+WxdWztfp8y/W1avv1P5rvlynz/+t3rjwSv3t3O9q0xVb6lNXf2G9d5MJ8Dcs5vKbV35Sb6+8VS+c/VV9cscttXnD9rp2+/7avHF73XDVgfrT2V/X2xffrN+8cny9d5UJECzm8uKbz9eb75yuT151oHZt3VcH9hyszRu21827v1G7tu6r66+6uc7967V6+a1T672rTIBgMZePb/tUnTrzy/rcnq/Xzi3X/c/Pdm7ZVzfv/kb98ewv69ptn163fWQ6BIs5zWp1dbWumG1Y+6ezK2rjbFPMfYG0TbCYy6xmVfVhrhQJFvOLv0rY0p3rY79eCyMBq7X6n2i96+mnn66nnnqqDh48WLfffvsH7ssQK2P0fX9D/LuWRnnG3uYQIw/xwWK9vfulXF29VD/+8fF68MEH3wvWiRMn6siRI7V72w312vm/rPeOMgH+l5C5vPrWn+szO79Sv3/96Tp74e913XXX1dGjR+vs2bO1tLRUS0tL9fLJldrxsb3rvatMgDMs5rLlnY/X9k076y//OFm3Hry1tu1dqW9/+Qe1/5Zr6+c/PVkPP/xwnTjx1frund+pW3/4vfXeXcLF35rT0t+wUv5+sMh9ueeee+qb3/9Sff6Lt9Rfz/2+dm3dVzs3f6IurJyv5eXl+sWTf6gHHnigNm3aVKdPn/5Irzf2qrAp34mxX6+lv2H5X0Lm8tBDD9XPfnSybthxoHZvvaG2bryqTp39Vb1x4dW68cYb6+jRo3XgwIE6c+bMeu8qEyBYzO3kyZO1ZeOV9YW936rNG969JWf3tuvrs7u+WrPZrPbv37/eu8hELPxvWEOcPqZsc4h/19K+vJ9Lly69999r3eS8YcPaQ6V9X28eCcdzHi2NQwzBGRZz+6C/VVy8eHG0fWHaBIu5vfTSS7WysrLmzy5dulSnTrnxmcUQLOayZ8+eWl5ernvvvff/wrS8vFz3339/Pffcc7Vjx45120emwxwWc1laWqrHH3+87rvvvnrhhRfqjjvuqLvuuquOHTtWTz75ZD322GN122231Z133rneu8oEjPrk5ynMaLX0h9lWLhw888wz9cQTT9Sjjz5ae/fufS9Yy8vLdffdd9fhw4fr0KFDH/n1ukzheLakpeWouwjWArd5uQarqurcuXP1yCOP1LFjx+r48eN16NChOnz4cB05cqSuueaaXq/XZQrHsyWCtdaLTSAEXcb+crYU+f969tln3wvWwYMH59pWl5a+Sy19d/tq8bu05usJ1kfbZhdfsvG09F1q6bvbV8p3yVVCIIZgATEEC4ghWEAMwQJiNLOAX0uzHqxt6p9RS+9vCldyh+AMC4ghWEAMwQJiCBYQQ7CAGIIFxBh1rGEILd2o3NLYxuh30U9gSZcpjAtM/Zg5wwJiCBYQQ7CAGIIFxBAsIIZgATFGXdO9r5bW027paS19t9kl5ZiNraXjObaWEuEMC4ghWEAMwQJiCBYQQ7CAGIIFxNg45oul3NE/xGXcvtvs+x5aGrFo6dL+EMezpe/L2OMQHlUP8D4EC4ghWEAMwQJiCBYQQ7CAGKOONfTV0uXtlIdCdJn6ihN9jf16KSM5XTyEAuB9CBYQQ7CAGIIFxBAsIIZgATEWPtYw9iXXlBUEWlrIv6+xV5xoacygS9d+pjy8IuUzcoYFxBAsIIZgATEEC4ghWEAMwQJizFYDrre3NCqR8tCEsbfZ9/W6TOF4DmHsB020lAhnWEAMwQJiCBYQQ7CAGIIFxBAsIEbEQyi6jD2CYMRisVo6nl3GPtZjS3m4ijMsIIZgATEEC4ghWEAMwQJiCBYQI2K1BhbLqMR4r9elpX0ZgrEG4LImWEAMwQJiCBYQQ7CAGIIFxFj4ag0tXVbtq++l/ZZGAobYz5QRhJaOS8qqIC09KKSLMywghmABMQQLiCFYQAzBAmIIFhBj1IdQtLQwxNgPIxj7snFLIwEtGfu49DX26ELfz3bsz90ZFhBDsIAYggXEECwghmABMQQLiDHqWEOXlEvDfY09RtFX30vYUxjpGPszmsLKJmNzhgXEECwghmABMQQLiCFYQAzBAmI0M9YwBS09xCDl0v4QpvDAjyGkfAe7OMMCYggWEEOwgBiCBcQQLCCGYAExjDU0YOzLzS092KLLEMdl7HGPlkYCprAiijMsIIZgATEEC4ghWEAMwQJiCBYQo5mxhpYeGNFXSysdTGEFgbG19Pl1aWlUYmzOsIAYggXEECwghmABMQQLiCFYQIxRxxpauoTdV0vjAn1fr6VL7V1Sxj3GXh1i7BUn+m7TQyiAy5pgATEEC4ghWEAMwQJiCBYQY7Y6hVu4gcuCMywghmABMQQLiCFYQAzBAmIIFhBDsIAYggXEECwghmABMQQLiCFYQAzBAmIIFhBDsIAYggXEECwghmABMQQLiCFYQIx/A6Wbc8fQEmfMAAAAAElFTkSuQmCC",
      "url": "https://bit-ledger-develop.s3.us-east-1.amazonaws.com/snapshots/d080778d-6c9b-46c0-bf8f-be62f6dbbc98.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Credential=ASIAR3FJE5EF2IMDTDPK%2F20261209%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261209T060443Z&X-Amz-Expires=604800&X-Amz-Security-Token=IQoJb3JpZ2luX2VjECYaCXVzLWVhc3QtMSJIMEYCIQCrPo19V3MgRpCncSREIsoZ4uWoYKzxdklTdDySyG1z5wIhANaUZf0l55W9T2Gw4DepGVancFa1HHPpFxnWFYhe%2BaOSKqAFCO7%2F%2F%2F%2F%2F%2F%2F%2F%2F%2FwEQARoMMTI3MDU2Mjc1NzIzIgwbLAMQ5NTbBUgE1pcq9AQie0ARFnei5mkpXToBFcPfBaRLPKu%2BuzvTs0rKIuD2M381MdQ%2Fzev6LFMeoydMO%2Fnm9pUnoA0pD9m7IHUjsubjwaHl0nWScJI%2Bm4kzhTrH%2ByNwPzr2Ji5FhwXvrlv0WVyedMJYzb6Td%2F4VlP8k9jKeRGCwtt8MuktApoDMvGBPPer5shH%2B6jZ1APuf%2FGM%2BTIP4deA%2BKaO1S9HWFVgCkiFk7saiwLJLRWqPiBald42pkVZ6Zluj7Hih0%2B5ZRK1wpUb%2FL3ITp42X0n6cj2Phlxnq3zpUyu9cI1YC%2FYELGPNXq%2BPnA%2FtlOdyv8u%2FviwHagHQGRvhkx5qYS1zboli6Y4BD%2BCrQjumWu6CLKJ4aPDZeMLj%2FHD8UDFfsaHZKfdBqsGPgxRQzyPO%2FdMwoc3vhHG9CMCB5UFFpcEuvs6JMZAEBa%2B0PLQ6QkjqypxhIv1N8GZnX3LNK30Ivf%2BZTdw5fNShVJuPhITsFOhJNyVB2cWnFPJkJYxYZjMTUwOheSlFSL%2B6LOlZETb57njN9e7zgfkmralfdnKS760U%2Bz5J%2FTLzj%2B2YHGUAcnk6qEjQ5TN8kRkcz9lsGWuX9Js9B682xqrl8uwOQc9fa2ozMFNSUcD0pul0OVDUQSEyPOZA1JtMpTLNtpMT6KMSDC7QVYeCyzIzA%2BarC43iMJs9nt8C811H7PpQ%2FUxLc8J%2BhLz5%2Fb5w9mXVht59LvPboN4mb%2FAo39GqMxXK6xPRTLyqDyotWhvtmXbLse3lGSoRvfzD1V3N5NkFfC%2FyqHg%2BifsGLQh4xy7YUNeHBZBIYAcLAb7bO9qIolC7xMoAhEV8tNnMjCr11vG%2FYFjOTMKTQ49gGOpgBgtHt1zO0xPRGUXk9Pe%2BhGxMOoctoGIdvmfigjVK%2BpZJQKR35LXZRUEA7Ezj5WCiReYeK8BZVPJJNY9uIjR3lh4gLbj2JpimGEn3F1emm%2BgD02mG2Txns4XvpdrAhWloEzlQP58ozG2pVA4F%2BTV%2F9tpXYxoEK1m7Jbzr6TIcv%2Fo2iYDPXFAiNKkDTpOEsr5A18RIssP4S4lg%3D&X-Amz-Signature=74b7be0d340fcd3135a8acf333b6cc7e855cb012575256122ab80039098364c4&X-Amz-SignedHeaders=host&x-amz-checksum-mode=ENABLED&x-id=GetObject"
    }
  },
  "metadata": {
    "requestId": "405993038657101825",
    "timestamp": "2026-12-09T06:04:43.894Z"
  },
  "details": {
    "hint": "Standard response for successful GET, PUT, PATCH, or DELETE requests."
  }
}
```

## 8. Transfer VDT

- Result: FAIL
- Method: `POST`
- URL: `https://develop-api.chainit.online/public-api/v1/vdt/transfer`
- Status: 400
- Time: 359 ms
- Authorization: Bearer [redacted]

### Request body

```json
{
  "entityId": "ccd8120f-4f23-45ec-bd81-aa17901e4b27",
  "toOrgId": "35b9b16b-bf53-4d81-b9bc-be071d497f4a"
}
```

### Response body

```json
{
  "status": 400,
  "success": false,
  "message": "The request is malformed or has invalid parameters.",
  "metadata": {
    "requestId": "405993044424269825",
    "timestamp": "2026-12-09T06:04:44.833Z"
  },
  "errorCode": "INVALID_INPUT",
  "errors": [
    {
      "field": "message",
      "message": "PrimaryVdt 20018ba4-4a01-47f5-8da6-cb086aa98cd4 is not minted (status=PENDING)"
    }
  ],
  "details": {
    "hint": "Ensure the input fields are valid and properly formatted."
  }
}
```

