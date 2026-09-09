import https from 'https';
import fs from 'fs';

const url = "https://mcp.unframer.co/mcp?id=ad5fedc1a08b4288bf61913ab33245e956e914041578f5971eaf5cf9e46c3721&secret=4eexXgFChOEwBTS9T0HunWyxGgwBSmYk";

async function sendJsonRpc(method, params = {}, id = 1) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({ jsonrpc: "2.0", id, method, params });
    const req = https.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(data) }); }
        catch (e) { resolve({ status: res.statusCode, data }); }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

async function callTool(name, args = {}, id = 3) {
  return sendJsonRpc('tools/call', { name, arguments: args }, id);
}

async function main() {
  await sendJsonRpc('initialize', {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "antigravity", version: "1.0.0" }
  }, 1);

  console.log('Fetching root page XML for augiA20Il...');
  const pageXmlRes = await callTool('getNodeXml', { nodeId: 'augiA20Il' }, 20);
  const text = pageXmlRes.data.result.content[0].text;
  fs.writeFileSync('website/page_root.xml', text);
  console.log('Saved page_root.xml, length:', text.length);

  // Check code override
  console.log('Reading code override...');
  const codeRes = await callTool('readCodeFile', { codeFileId: 'HUqtSMK' }, 21);
  console.log('Code file:', JSON.stringify(codeRes.data, null, 2).slice(0, 1000));
}

main().catch(console.error);
