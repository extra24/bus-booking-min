# Bus Booking min - 로컬 테스트

## 1) 로컬(람다 전)

```bash
npm i
npm run start:mock   # http://127.0.0.1:4000
```

## 2) 브라우저 콘솔

```javascript
localStorage.setItem("HTTP_API_BASE", "http://127.0.0.1:4000");
localStorage.removeItem("WS_URL"); // 로컬은 폴링
location.reload();
```
