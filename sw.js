// 인터넷 없이도 열리게 한 번 받은 파일을 저장(배포할 때 deploy.py가 만듦)
const V = 'loop-1206213835';
const FILES = ["./", "app.js?v=1206213835", "assets/fonts/PretendardVariable.woff2", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png", "assets/img/000fa547a49ba3516ed1466094959f4ba456af89.webp", "assets/img/009fd79ae8ac678f4389e63ff000b760b73039af.webp", "assets/img/015bfab5994c600e5c940612b88368336078fbb4.webp", "assets/img/063d4e3d1e333072809d835d30e1826db3ba20bb.webp", "assets/img/07392558b639a7bfa4ef519a40234729882426ae.webp", "assets/img/0a190d8bd14d4f03eca8851f3d1bd801949ecacd.webp", "assets/img/0e22e35131666f2a971f1fea9d47bb4295fc1c52.jpg", "assets/img/0f9a41338992bcb482fc2808858490fad8386629.webp", "assets/img/0ffd92a8d132ec5b306333333d41bcbbdaba96bc.webp", "assets/img/132abe374f917f983e31de05771b0db0834b7b7f.webp", "assets/img/13648dc79add7ee20fac653189e8588a7a9a9dc6.webp", "assets/img/15e5c9f1248d8097dec2e3059f7715f15dd3ad27.webp", "assets/img/1b70fef6422a7923fc4eb632efef6f93e2d46a0f.webp", "assets/img/1e5e042c434dc0c8bad9a5a518c1973037daa428.webp", "assets/img/20615d7f4f57d25f5ea4cf6cedb0550bbd2b6b0b.webp", "assets/img/23f8d4272c1bf6cc7353ac50cf63286e446a1405.webp", "assets/img/2bb4679c146e82b3da08a322e246720df0b1844c.webp", "assets/img/2ecf46d6c269c32d0f82b10f1ff88650c9845bfd.webp", "assets/img/3070d38b01aee3dd6f49c1ee318bf865fbf3004d.webp", "assets/img/369594ca00664d94a196a6a8455b503433d29f3e.webp", "assets/img/378c44edfc1cf74066959d264a9274e792a0a568.webp", "assets/img/3bec14176f609f61933196b67315f39c4dd365b7.webp", "assets/img/3c96bd95db6d582561f39745475dd5c2b0638df7.webp", "assets/img/3d1943ccfea0ac6061f46580199fc0be601376c2.webp", "assets/img/3dbb607f9649380b05bf1e3a7f57c0e1fd83eb67.webp", "assets/img/3df3366c3aafe2d992a51da02ffa3ca3561e710c.webp", "assets/img/43a8c0b70a281a286d707abb81dfd5cf184f064a.webp", "assets/img/4518f2231cb3ac0f16c809cb8098f9bb04da9599.webp", "assets/img/46897b0d751ee47e81ec34bceba3fc375c60b622.webp", "assets/img/46a51e9118f83576f69be6b49fa55be5bfb2eda0.webp", "assets/img/47389e1af3d2ad8e7992cf027ea40e552bf54ee4.webp", "assets/img/49f0fc67b1fcaea9aed23809074ee41588d73567.webp", "assets/img/4c8a2b4457f9df21aa8dc7ade935b0696f5ee90c.webp", "assets/img/50870917c5ae0d4892e51e69b2877fc6e2c5a313.webp", "assets/img/5190fba0252b00a58baede0c7f916d06da003428.webp", "assets/img/5ddcb0c4ee82f4145e80ba7cb5a360c60ed52409.webp", "assets/img/5eaa61ea4499b5c1f2ace2f23145fb370b317993.webp", "assets/img/5ff2441143bde131c44ec4cb354b7b584b4791c8.webp", "assets/img/601f7112a38798cd7dce90a0714fb79c89c75312.webp", "assets/img/660798bd1e11d951163e2f5193410406d071371d.webp", "assets/img/6b0b086eed6c67cff6884bb24d9bd4fdd048af28.webp", "assets/img/6bd12567f59281348f4f50e13005810b4e9e5ddc.webp", "assets/img/6c46edd9a75c2627e5262df776e0137bb78d57a2.webp", "assets/img/6ebbc7e24f089fcc099d7df13c38ddbe2b5cd60d.webp", "assets/img/70e7f4b587e2d7b37dc748333dff3227fef92b8f.webp", "assets/img/719fe1ec0b0ac8e275b7859c6103e7ed04910b96.webp", "assets/img/72c4431bfe024e5489fe1ef1482d1e6bbbfa915c.webp", "assets/img/763e27ff64bf5bdaa996bbfac0837229d5d68fc6.png", "assets/img/789224003e511a48df0746d0359e8d49a174b694.webp", "assets/img/7b43418c3d3d3f465251f54156e1fffbf5586183.png", "assets/img/7efcd6d859b967d53039e7716a35e2a4cb17715f.webp", "assets/img/7faef2b682d1b176907e0dd4c1eaa8d181074616.webp", "assets/img/80aa36778652e59293ca6bb7c1618b3c20829683.webp", "assets/img/828c89e9a8ffb9401b5c143c529612272084c4b3.webp", "assets/img/8655b35060d0dd5083ff00b0763a0a1e96c07be1.webp", "assets/img/8d75c84ef411efbd8ae3ea00ccd58d8538f19377.webp", "assets/img/8dcf845f116464eddc926eed8d705a8d489aadfc.webp", "assets/img/91c4e1212d1b582ab3e205a1bc1ab7750e958819.webp", "assets/img/928ee281e4c153fd20aff60f6f1a9bce262c083e.webp", "assets/img/934dedea0a7de885a08967e0712b5499191e70bc.png", "assets/img/955981df8c32e28011e37424e5ec84d1a4f5d5a8.webp", "assets/img/95e594f09717f4c6db38044ad6e68b95dbfcb599.webp", "assets/img/95e69ae68e0bd74ef267f6bf53a72a00ad617d48.webp", "assets/img/965c35d55531004f0fad770c39e262d0ee89e07a.webp", "assets/img/97e589ca1d9af5f3a2c386b1218c2c69928b22b4.webp", "assets/img/98a5d33f473993e9a43fb4d71f8379679b830f57.webp", "assets/img/98e65534ca5f11dec1356fc715dc73b2694286d5.webp", "assets/img/9be7a5e447ba0920cde3504f18fc530801f611a6.webp", "assets/img/9ca341c80a4541a890f7f3872b6a5bfd29b2d836.png", "assets/img/9d1d5b6c29ddab1d1dae754a93118c2cc3083573.webp", "assets/img/9d6c13298d62550e3e31cdb79581f0a746ea9d8f.webp", "assets/img/a7a72d572a46ad5306259a8d66cf4eac0c310f6c.webp", "assets/img/a9108e281c361aa6510d9284f000f39b102614cf.webp", "assets/img/ae55269eda94861936229c0027a9c5dfac72f875.webp", "assets/img/aedf63f75d5916415cc1aa409c8eb9298c5492b2.webp", "assets/img/b0a95df47b8c9c14a0d7d8873edbd49fb4488f80.webp", "assets/img/b4ec1de83afaed450e277ad704a629f1331b4904.webp", "assets/img/b718ee5a4c732a49010dafeebf09f32306c628dd.webp", "assets/img/b750d7a7a2b0bc37bf3ad2b692dcff8c2ddbf1fc.webp", "assets/img/b8d22bdd12ac4cc63efc29aa6393a65b86d7acea.webp", "assets/img/ba61ccafab9b8b0a786817dc977b4457e9120ce8.webp", "assets/img/be7a3889f57536c1431d4233b5c28a94452f7ecd.webp", "assets/img/c108e7e4d77be0bc9327a9ee4d63d9986a17d778.jpg", "assets/img/c24168c899f6a9d33190d15394a409edfbc99855.webp", "assets/img/c26d0f4e6f1d97cbbc8bf76776266dd85318da8e.png", "assets/img/c3125fb94005eb105a7805381d9e88d2e90eb1b9.webp", "assets/img/c3b80e52c9de714acddd47ed7c4db89498d904b0.webp", "assets/img/c51054ff7fb29e88c5c1a59aeb15a30a5339d6c8.webp", "assets/img/c5af577b62875e3c9ee76225a470eec84dcf726e.jpg", "assets/img/c713775a28a1d1290bb113d51f06e66100f56adf.webp", "assets/img/ca52de9973f7b17fa423d28188a5044c34cdc711.webp", "assets/img/d8536d9e836983107d860f183018f076f0bc3ee2.webp", "assets/img/d938b30dfda367191ac5e8f5d7bfccceeb38fe14.webp", "assets/img/da2faa78bdf03bea61ef2d0add40c18da2338de8.webp", "assets/img/db7efe6170e807a28feaa0ddf09387e15bf4cfcc.jpg", "assets/img/dd3b1a5ed7db644c197314328f647774bd86226e.png", "assets/img/e39160c7d7c42a6cee86b5b547bd473ee8ab1a04.webp", "assets/img/e3ccc4094e8328a957190c6d3d9c7b528924ad30.webp", "assets/img/e9411d392b6579f3034e931b06bc304c3d01ee66.jpg", "assets/img/ecbfd2233a59884da23b7c956ea762b6c1f7eb25.webp", "assets/img/eeb3fb2738fb8c151f8ef80e65446751294fc521.png", "assets/img/eef13cd47888ce82d01d2c51595e10e070febdb6.webp", "assets/img/ef65797c60a523cf6e80013a35519c7720a934ce.webp", "assets/img/fb2af81d8110c40e5b4c10ba22707f9b73188d44.png", "assets/loop-logo.svg", "assets/map/14/6986_3173.webp", "assets/map/14/6986_3174.webp", "assets/map/14/6987_3173.webp", "assets/map/14/6987_3174.webp", "assets/map/15/13972_6347.webp", "assets/map/15/13972_6348.webp", "assets/map/15/13972_6349.webp", "assets/map/15/13973_6347.webp", "assets/map/15/13973_6348.webp", "assets/map/15/13973_6349.webp", "assets/map/15/13974_6347.webp", "assets/map/15/13974_6348.webp", "assets/map/15/13974_6349.webp", "assets/map/15/13975_6347.webp", "assets/map/15/13975_6348.webp", "assets/map/15/13975_6349.webp", "assets/pit-symbol.svg", "assets/pit-wordmark.svg", "assets/splash/launch_1179x2556.jpg", "assets/splash/launch_1206x2622.jpg", "assets/splash/wave.mp4", "assets/splash/wave_poster.jpg", "data/map.js?v=1206213835", "data/screens.js?v=1206213835", "data/splash.js?v=1206213835", "data/topc.js?v=1206213835", "extras.js?v=1206213835", "index.html", "manifest.webmanifest", "map.js?v=1206213835", "style.css?v=1206213835"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function slice(hit, range) {
  return hit.arrayBuffer().then(buf => {
    const m = /bytes=(\d*)-(\d*)/.exec(range) || [], size = buf.byteLength;
    const a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], size - 1) : size - 1;
    return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
  });
}
async function page(req) {   // 첫 화면: 새 판 먼저, 늦거나 끊기면 저장본
  const c = await caches.open(V);
  try {
    const r = await Promise.race([fetch(req, { cache: 'no-store' }), new Promise((_, no) => setTimeout(() => no(new Error('late')), 3500))]);
    if (r && r.ok && !r.redirected) return r;
    throw new Error('bad');
  } catch (e) {
    return (await c.match('./')) || (await c.match('index.html')) || fetch(req);
  }
}
async function file(req) {
  const c = await caches.open(V);
  let hit = await c.match(req);
  if (!hit) {
    const u = new URL(req.url);
    if (u.search && /[?&]v=/.test(u.search)) {   // 판 번호가 붙은 파일: 새 판이면 받아서 저장
      try { const r = await fetch(req); if (r.ok) { c.put(req, r.clone()); return r; } } catch (e) {}
    }
    hit = await c.match(req, { ignoreSearch: true });
  }
  if (!hit) {
    if (/\/assets\/map\//.test(req.url)) {   // 지도 조각: 처음 볼 때 받아 저장
      const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
    }
    return fetch(req);
  }
  const range = req.headers.get('range');
  return range ? slice(hit, range) : hit;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((req.mode === 'navigate' ? page(req) : file(req)).catch(() => fetch(req)));
});
