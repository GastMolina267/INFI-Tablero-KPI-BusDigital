"""Export only the dashboard aggregates for the presets shown on GitHub Pages."""
from html.parser import HTMLParser
import json

from dashboard_service import DashboardService
from scripts.prepare_dashboard import ROOT, prepare
from server import dashboard_csv


class PeriodOptions(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_period_select = False
        self.periods = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == 'select':
            self.in_period_select = attributes.get('id') == 'period-select'
        if tag == 'option' and self.in_period_select and '|' in attributes.get('value', ''):
            self.periods.append(tuple(attributes['value'].split('|')))

    def handle_endtag(self, tag):
        if tag == 'select':
            self.in_period_select = False


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False), encoding='utf-8')


def main():
    destination = ROOT / 'dist-pages'
    parser = PeriodOptions()
    parser.feed((destination / 'index.html').read_text(encoding='utf-8'))
    if not parser.periods:
        raise ValueError('El tablero no contiene períodos para publicar.')

    service = DashboardService(prepare())
    metadata = service.metadata()
    allowed = ('source', 'sha256', 'cutoff', 'cutoff_at', 'stable_from', 'default_start', 'default_end',
               'inventory', 'validation', 'wifi_base', 'target_base', 'ads')
    public_data = destination / 'data'
    public_data.mkdir(exist_ok=True)
    write_json(public_data / 'meta.json', {key: metadata[key] for key in allowed})
    for start, end in parser.periods:
        period_dir = public_data / f'{start}_{end}'
        period_dir.mkdir(exist_ok=True)
        write_json(period_dir / 'onboard.json', service.onboard(start, end))
        for ad in [None, *(item['id'] for item in metadata['ads'])]:
            result = service.dashboard(start, end, ad)
            name = ad or 'all'
            write_json(period_dir / f'{name}.json', result)
            (period_dir / f'{name}.csv').write_text(dashboard_csv(metadata, result), encoding='utf-8', newline='')
        print(f'Agregados preparados para {start} a {end}.', flush=True)


if __name__ == '__main__':
    main()
