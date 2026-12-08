"""Local dashboard server. Only aggregates and explicitly public assets are served."""
import argparse
import csv
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import io
import json
import mimetypes
from pathlib import Path
import socket
from urllib.parse import parse_qs,urlsplit

from dashboard_service import DashboardService
from scripts.prepare_dashboard import ROOT,prepare


def run(port=8080,source_cache=None,import_only=False,reimport=False,dev=False):
    database=prepare(source_cache,reimport)
    if import_only:return
    service=DashboardService(database)
    public=ROOT/'dist' if not dev and (ROOT/'dist/index.html').exists() else ROOT/'web'
    vendor={
      '/vendor/chart.umd.js':ROOT/'node_modules/chart.js/dist/chart.umd.js',
      '/assets/inter-latin.woff2':ROOT/'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
    }
    class Handler(BaseHTTPRequestHandler):
        def send(self,status,content,kind='application/json; charset=utf-8',filename=None):
            content=content.encode('utf-8') if isinstance(content,str) else content
            self.send_response(status)
            self.send_header('Content-Type',kind)
            self.send_header('Content-Length',str(len(content)))
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Cache-Control','no-store' if kind.startswith('application/json') else 'no-cache')
            if filename:self.send_header('Content-Disposition',f'attachment; filename="{filename}"')
            self.end_headers();self.wfile.write(content)

        def do_GET(self):
            url=urlsplit(self.path)
            try:
                if url.path=='/api/meta':
                    self.send(200,json.dumps(service.metadata(),ensure_ascii=False));return
                if url.path=='/api/onboard':
                    qs=parse_qs(url.query)
                    start=qs.get('start',[service.meta['default_start']])[0]
                    end=qs.get('end',[service.meta['default_end']])[0]
                    self.send(200,json.dumps(service.onboard(start,end),ensure_ascii=False,allow_nan=False));return
                if url.path in ['/api/dashboard','/api/export.csv']:
                    qs=parse_qs(url.query)
                    start=qs.get('start',[service.meta['default_start']])[0]
                    end=qs.get('end',[service.meta['default_end']])[0]
                    ad=qs.get('ad',[None])[0] or None
                    data=service.dashboard(start,end,ad)
                    if url.path.endswith('.csv'):
                        stream=io.StringIO(newline='');writer=csv.writer(stream)
                        writer.writerow(['fuente',service.meta['source']]);writer.writerow(['zona_horaria','UTC-3'])
                        writer.writerow(['desde',start,'hasta',end]);writer.writerow(['anuncio',ad or 'Todos'])
                        writer.writerow(['corte_historico',service.meta['cutoff_at']])
                        writer.writerow(['notas',' '.join(data['notes'])])
                        writer.writerow(['alcance_filtro','Anuncio: solo publicidad. Audiencia y WiFi: todo el portal.'])
                        writer.writerow(['metrica','valor','unidad'])
                        for key,label,unit in [('active','Cuentas con acceso','cuentas'),('retention','Retencion de acceso','%'),('reach','Alcance identificado','cuentas'),('ctr','CTR','%'),
                                               ('wifi_users','Usuarios WiFi a bordo','usuarios'),('wifi_retention','Retencion WiFi','%'),('penetration','Penetracion del portal','%'),
                                               ('wifi_new','Usuarios WiFi nuevos','usuarios'),('wifi_sessions','Sesiones WiFi','sesiones'),('wifi_gb','Datos consumidos','GB')]:
                            writer.writerow([label,data['current'][key],unit])
                        writer.writerow([]);writer.writerow(['fecha','acceso_unico_diario','alcance_unico_diario','impresiones','clics','CTR_porcentaje','usuarios_wifi_diarios','sesiones_wifi'])
                        for row in data['daily']:writer.writerow([row.get(k) for k in ['day','active','reach','views','clicks','ctr','wifi_users','wifi_sessions']])
                        self.send(200,'\ufeff'+stream.getvalue(),'text/csv; charset=utf-8',f'busdigital-{start}-{end}.csv');return
                    self.send(200,json.dumps(data,ensure_ascii=False,allow_nan=False));return
                if url.path.startswith('/api/'):
                    self.send(404,json.dumps({'error':'Recurso no encontrado.'}));return
                target=(public/('index.html' if url.path=='/' else url.path.lstrip('/'))).resolve()
                if not target.is_relative_to(public.resolve()):
                    self.send(404,'No encontrado','text/plain; charset=utf-8');return
                if not target.is_file():target=vendor.get(url.path,target)
                if not target.is_file():
                    self.send(404,'No encontrado','text/plain; charset=utf-8');return
                kind=mimetypes.guess_type(str(target))[0] or 'application/octet-stream'
                if target.suffix=='.js':kind='text/javascript'
                self.send(200,target.read_bytes(),kind)
            except ValueError as error:
                self.send(400,json.dumps({'error':str(error)},ensure_ascii=False))
            except (BrokenPipeError,ConnectionResetError):pass
            except Exception as error:
                print(f'Error local: {error}',flush=True)
                self.send(500,json.dumps({'error':'No fue posible consultar la base local.'}))

        def log_message(self,format,*args):
            if args and str(args[1]) not in ('200','304'):super().log_message(format,*args)

    class LocalServer(ThreadingHTTPServer):
        allow_reuse_address=False

        def server_bind(self):
            # Windows otherwise permits two servers to bind the same port,
            # causing requests to reach an older orphaned development process.
            if hasattr(socket,'SO_EXCLUSIVEADDRUSE'):
                self.socket.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
            super().server_bind()

    try:
        server=LocalServer(('127.0.0.1',port),Handler)
    except OSError:
        raise SystemExit(f'El puerto {port} está en uso. Detené la instancia anterior o ejecutá npm run dev -- --port {port+1}.') from None
    print(f'BusDigital KPI · http://127.0.0.1:{port}',flush=True)
    print('Datos reales del dump · Córdoba UTC−3 · Ctrl+C para detener',flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8080)
    parser.add_argument('--source-cache',type=Path)
    parser.add_argument('--import-only',action='store_true')
    parser.add_argument('--reimport',action='store_true')
    parser.add_argument('--dev',action='store_true')
    args=parser.parse_args()
    run(args.port,args.source_cache,args.import_only,args.reimport,args.dev)
