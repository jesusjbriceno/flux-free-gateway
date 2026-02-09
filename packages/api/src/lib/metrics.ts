/**
 * Colector de métricas para Aura Free Gateway.
 * Expone métricas en formato Prometheus text exposition vía /metrics.
 * Sin dependencias externas — implementación ligera.
 */

interface CounterEntry {
  value: number;
  labels: Record<string, string>;
}

interface HistogramEntry {
  count: number;
  sum: number;
  buckets: Map<number, number>; // threshold → count
  labels: Record<string, string>;
}

const DEFAULT_BUCKETS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];

class MetricsRegistry {
  private counters = new Map<string, CounterEntry[]>();
  private histograms = new Map<string, { buckets: number[]; entries: HistogramEntry[] }>();
  private gauges = new Map<string, CounterEntry[]>();

  /** Incrementa un counter */
  inc(name: string, labels: Record<string, string> = {}, value = 1) {
    if (!this.counters.has(name)) this.counters.set(name, []);
    const entries = this.counters.get(name)!;
    const existing = entries.find(e => this.labelsMatch(e.labels, labels));
    if (existing) {
      existing.value += value;
    } else {
      entries.push({ value, labels });
    }
  }

  /** Setea un gauge */
  set(name: string, labels: Record<string, string> = {}, value: number = 0) {
    if (!this.gauges.has(name)) this.gauges.set(name, []);
    const entries = this.gauges.get(name)!;
    const existing = entries.find(e => this.labelsMatch(e.labels, labels));
    if (existing) {
      existing.value = value;
    } else {
      entries.push({ value, labels });
    }
  }

  /** Observa un valor en un histograma (ej: duración en ms) */
  observe(name: string, labels: Record<string, string> = {}, value: number = 0) {
    if (!this.histograms.has(name)) {
      this.histograms.set(name, { buckets: DEFAULT_BUCKETS, entries: [] });
    }
    const hist = this.histograms.get(name)!;
    let entry = hist.entries.find(e => this.labelsMatch(e.labels, labels));
    if (!entry) {
      entry = {
        count: 0,
        sum: 0,
        buckets: new Map(hist.buckets.map(b => [b, 0])),
        labels,
      };
      hist.entries.push(entry);
    }
    entry.count++;
    entry.sum += value;
    for (const threshold of hist.buckets) {
      if (value <= threshold) {
        entry.buckets.set(threshold, (entry.buckets.get(threshold) ?? 0) + 1);
      }
    }
  }

  /** Genera la salida en formato Prometheus text exposition */
  serialize(): string {
    const lines: string[] = [];

    // Counters
    for (const [name, entries] of this.counters) {
      lines.push(`# TYPE ${name} counter`);
      for (const e of entries) {
        lines.push(`${name}${this.formatLabels(e.labels)} ${e.value}`);
      }
    }

    // Gauges
    for (const [name, entries] of this.gauges) {
      lines.push(`# TYPE ${name} gauge`);
      for (const e of entries) {
        lines.push(`${name}${this.formatLabels(e.labels)} ${e.value}`);
      }
    }

    // Histograms
    for (const [name, hist] of this.histograms) {
      lines.push(`# TYPE ${name} histogram`);
      for (const entry of hist.entries) {
        for (const [threshold, count] of entry.buckets) {
          lines.push(`${name}_bucket${this.formatLabels({ ...entry.labels, le: String(threshold) })} ${count}`);
        }
        lines.push(`${name}_bucket${this.formatLabels({ ...entry.labels, le: '+Inf' })} ${entry.count}`);
        lines.push(`${name}_sum${this.formatLabels(entry.labels)} ${entry.sum}`);
        lines.push(`${name}_count${this.formatLabels(entry.labels)} ${entry.count}`);
      }
    }

    return lines.join('\n') + '\n';
  }

  private labelsMatch(a: Record<string, string>, b: Record<string, string>): boolean {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    if (ka.length !== kb.length) return false;
    return ka.every((k, i) => k === kb[i] && a[k] === b[k]);
  }

  private formatLabels(labels: Record<string, string>): string {
    const entries = Object.entries(labels);
    if (entries.length === 0) return '';
    return `{${entries.map(([k, v]) => `${k}="${v}"`).join(',')}}`;
  }
}

export const metrics = new MetricsRegistry();
