/* 
* Translation endpoint. Works like a separate backend server to bypass missing CORS when requesting duck-duck harness.
*/

const LanguageTo = "ru";

async function translateEnToRu(text) {
    const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${LanguageTo}&dt=t&q=${text}`);
    if (!response.ok) {
      throw new Error(`Request failed, status code: ${response.status}`);
    }

    const data = await response.json();

    // The unofficial interface returns a nested array, where the translated text is located at data[0][0][0]
    if (Array.isArray(data) && data[0] && Array.isArray(data[0][0])) {
        console.log(data);
      return data[0].map(item => item[0]).join('');
    } else {
      throw new Error('Failed to parse response format');
    }
}


async function translateDuckDuck(text) {
  const result = await fetch(`https://duckduckgo.com/translation.js?vqd=4-68098537175555316835682755978645551079&query=translate&to=${LanguageTo}&jsa=eyJ2IjoxLCJoIjo1NDAxOH0%3D&jsa_hash=eyJoIjoiYTM3ODk1NGM2ZDZmNzAxY2VjNjdlZDNiYWI3MDRlMGMiLCJ2IjoxfQ%3D%3D&dp=tYsiwlIdRHKFp58lye94aJHxM8Q-Z9A7VVm-Mysn5zhpPjE6PKXY8njnbW7Bi2D4vNNDc_XmFquD4RA9vCV2lC98kRDorNMxTPv5zghcutNehhcLhzro4ToXtBD6ISzA4ieWrxm8jrCkivA4T4PS-ibBSTExnPTpyWT76_DlemNo5v_B3590uTlse6qqdoZ4vDS0AenpXmvgwGuplsWaCg.-GLGgl2cdE8eKAXwBxT1Bg`, {
      "body": text,
      "method": "POST"
  });

  return (await result.json())["translated"];
}

async function trans(text) {
  return await translateDuckDuck(text);
}

const caching = new Map();
// Setup default cache
caching.set("ON", "ВКЛ");
caching.set("OFF", "ВЫКЛ");

const http = require('http');
const server = http.createServer(async (req, res) => {
  try {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    const blockRegex = /(\<.+\>)/g;

    let body = "";
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', async () => {
      if (body.length > 1) {
        if (caching.has(body)) {
          res.end(caching.get(body));
        } else {
          const org = body;
          body = body
            .replaceAll("\\|", "")
            .replaceAll("\\^", "")
            .replaceAll("|", "")
            .replaceAll("^", "")
            .replaceAll("\\", "")
            .replaceAll("\n", "");
          let trst = await trans(body);
          caching.set(org, trst);
          console.log(`${body} -> ${trst}`);

          res.end(trst);
        }
      } else {
        res.end(body);
      }
    }); 
  } catch (e) {
    console.log(e);
    res.end("Failed to translate!");
  }
  // console.log(caching);
});

const PORT = 7195;
server.listen(PORT, () => console.log(`127.0.0.1:${PORT}`));
