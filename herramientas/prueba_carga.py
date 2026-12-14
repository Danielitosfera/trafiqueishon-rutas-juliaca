"""Prueba de carga: imita a N navegadores abiertos en el mapa (cada 3 s piden micros cercanas y tiempos de llegada).
Uso:   pip install aiohttp
       python3 herramientas/prueba_carga.py 300,600,1000 40            # usuarios por etapa, segundos por etapa
Variables: API=http://IP:8080 (por defecto localhost)  CHOFERES=100 (choferes enviando GPS; necesita ADMIN_USUARIO/ADMIN_CLAVE)
           LT=1 (imprime una linea de tiempo cada 5 s)   ADMIN_USUARIO / ADMIN_CLAVE
IMPORTANTE: ejecutela desde OTRA maquina, no la del servidor, y suba LIMITE_GENERAL del gateway si todas las peticiones salen de una sola IP.
"""
import asyncio, aiohttp, random, time, sys, statistics, json, os
G = os.environ.get("API", "http://localhost:8080")
ADM = (os.environ.get("ADMIN_USUARIO", "admin"), os.environ.get("ADMIN_CLAVE", ""))
ETAPAS = [int(x) for x in sys.argv[1].split(",")]   # usuarios simultaneos por etapa
DUR = int(sys.argv[2])                              # segundos por etapa
lat = {}   # etapa -> lista (segundos, status)
res = []
def pto(): return (-15.4897 + random.uniform(-.03, .03), -70.1195 + random.uniform(-.03, .03))

async def get(s, url, params=None):
    t = time.perf_counter()
    try:
        async with s.get(G + url, params=params) as r:
            await r.read(); res.append((time.perf_counter() - t, r.status, time.time()))
    except Exception as e:
        res.append((time.perf_counter() - t, 0, time.time()))

async def usuario(s, stop):
    la, lo = pto()
    await asyncio.sleep(random.uniform(0, 3))
    await get(s, "/ruta/cercanas", {"lat": la, "lon": lo, "n": 5})
    await get(s, "/paradero/cercanos", {"lat": la, "lon": lo, "radio": 300})
    await get(s, "/micro/apariencias")
    linea = random.random() < .5
    ciclo = 0
    while not stop.is_set():
        await get(s, "/seguimiento/micros/cercanas", {"lat": la, "lon": lo, "radio": 3500})
        if linea:
            for sent in ("IDA", "VUELTA"):
                await get(s, "/seguimiento/eta", {"rutaId": random.randint(1, 8), "sentido": sent, "lat": la, "lon": lo})
        ciclo += 1
        if ciclo % 10 == 0: await get(s, "/micro/apariencias")
        try: await asyncio.wait_for(stop.wait(), 3 + random.uniform(-.3, .3))
        except asyncio.TimeoutError: pass

CHOF = int(__import__('os').environ.get('CHOFERES', '0'))
async def chofer(s, stop, tok, i):
    hdr = {"Authorization": "Bearer " + tok}
    ruta = i % 8 + 1; la, lo = pto()
    await asyncio.sleep(random.uniform(0, 4))
    while not stop.is_set():
        la += random.uniform(-.0003, .0003); lo += random.uniform(-.0003, .0003)
        t = time.perf_counter()
        try:
            async with s.post(G + "/seguimiento/posicion", json={"placa": f"CARGA-{i:03d}", "rutaId": ruta, "sentido": "IDA", "lat": la, "lon": lo, "velocidadKmh": 25}, headers=hdr) as r:
                await r.read(); res.append((time.perf_counter() - t, r.status, time.time()))
        except Exception:
            res.append((time.perf_counter() - t, 0, time.time()))
        try: await asyncio.wait_for(stop.wait(), 4)
        except asyncio.TimeoutError: pass

async def linea_tiempo():
    t0 = time.time(); ult = 0
    while True:
        await asyncio.sleep(5)
        w = [r for r in res if time.time() - 5 <= r[2]]
        if not w: continue
        cods = {}
        for r in w: cods[r[1]] = cods.get(r[1], 0) + 1
        l = sorted(r[0]*1000 for r in w)
        print(f"  t+{time.time()-t0:3.0f}s  req={len(w):4d}  codigos={cods}  p95={l[int(len(l)*.95)]:.0f}ms", flush=True)

def pct(v, p): v = sorted(v); return v[min(len(v) - 1, int(len(v) * p))] if v else 0

async def main():
    conn = aiohttp.TCPConnector(limit=0)
    async with aiohttp.ClientSession(connector=conn, timeout=aiohttp.ClientTimeout(total=15)) as s:
        print(f"{'usuarios':>8} {'req/s':>7} {'ok%':>6} {'p50ms':>7} {'p95ms':>7} {'p99ms':>7} {'429':>5} {'5xx':>5} {'timeout/err':>11}", flush=True)
        for n in ETAPAS:
            stop = asyncio.Event(); res.clear()
            tareas = [asyncio.create_task(usuario(s, stop)) for _ in range(n)]
            if CHOF:
                tk = await (await s.post(G + "/auth/login", json={"usuario": ADM[0], "clave": ADM[1]})).json()
                tareas += [asyncio.create_task(chofer(s, stop, tk["token"], i)) for i in range(CHOF)]
            if __import__('os').environ.get('LT'): asyncio.create_task(linea_tiempo())
            await asyncio.sleep(8)           # calentamiento (entradas escalonadas)
            res.clear(); t0 = time.time()
            await asyncio.sleep(DUR)
            datos = [r for r in res if r[2] >= t0]; dt = time.time() - t0
            stop.set(); await asyncio.gather(*tareas, return_exceptions=True)
            lat_ok = [r[0] * 1000 for r in datos if 200 <= r[1] < 300]
            ok = len(lat_ok); tot = len(datos) or 1
            print(f"{n:>8} {len(datos)/dt:>7.0f} {100*ok/tot:>6.1f} {pct(lat_ok,.5):>7.0f} {pct(lat_ok,.95):>7.0f} {pct(lat_ok,.99):>7.0f} {sum(1 for r in datos if r[1]==429):>5} {sum(1 for r in datos if r[1]>=500):>5} {sum(1 for r in datos if r[1]==0):>11}", flush=True)
asyncio.run(main())
