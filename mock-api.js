// npm i express
import express from "express";
import cors from "cors";
const app = express();

app.use(cors()); // CORS 미들웨어를 추가하여 모든 출처의 요청을 허용합니다.
app.use(express.json());

let stats = { requests: 0, processed: 0, success: 0 };
const q = [];

app.post("/api/book-bus", (req, res) => {
  stats.requests++;
  q.push(req.body || {});
  res.json({ status: "queued" });
});

app.get("/api/stats", (req, res) => {
  res.json({
    processed: stats.processed,
    success: stats.success,
    requests: stats.requests,
  });
});

// 0.2초마다 큐 1건 처리(성공 확률 90%)
setInterval(() => {
  const job = q.shift();
  if (job) {
    stats.processed++;
    if (Math.random() < 0.9) stats.success++;
  }
}, 200);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log("mock api on http://127.0.0.1:" + PORT));
