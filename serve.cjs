const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, 'dist');
http.createServer((req,res) => {
  const parts = new URL(req.url, 'http://localhost').pathname;
  const target = path.resolve(root,'.'+(parts === '/' ? '/index.html' : parts));
  if (!target.startsWith(root+path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(target,(err,data) => {
    if(err) { res.writeHead(404).end(); return; }
    const mime = {'.css':'text/css','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
    res.setHeader('Content-Type',mime[path.extname(target)]||'application/octet-stream');
    res.end(data);
  });
}).listen(Number(process.env.PORT||4178),'127.0.0.1',()=>console.log('http://127.0.0.1:'+String(process.env.PORT||4178)));
