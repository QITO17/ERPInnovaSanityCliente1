import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '../../core/auth/session.service';
import { ArticuloManual, DocumentoManual } from './manuales.model';
import { ManualesService } from './manuales.service';
import { articulosManual, buscarManuales, pdfCapitulo } from './manuales.utils';

@Component({
  selector: 'app-manuales',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  templateUrl: './manuales.html',
  styleUrl: './manuales.scss',
})
export class Manuales implements OnInit {
  private readonly service = inject(ManualesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly tituloArticulo = viewChild<ElementRef<HTMLElement>>('tituloArticulo');
  readonly session = inject(SessionService);

  readonly documento = signal<DocumentoManual | null>(null);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly busqueda = signal('');
  readonly capituloId = signal('');
  readonly articuloId = signal('');
  readonly pdfCapitulo = pdfCapitulo;
  readonly todos = computed(() => articulosManual(this.documento()));
  readonly capitulo = computed(() =>
    this.documento()?.chapters.find((c) => c.id === this.capituloId()),
  );
  readonly articulo = computed(() => this.todos().find((a) => a.article.id === this.articuloId()));
  readonly resultados = computed(() =>
    buscarManuales(this.documento(), this.busqueda(), this.capituloId()),
  );
  readonly relacionados = computed(() => {
    const ids = this.articulo()?.article.related ?? [];
    return this.todos().filter((a) => ids.includes(a.article.id));
  });
  readonly destacados = computed(() => {
    const ids = ['nueva-recepcion', 'conteo-fisico', 'mermas-y-pcc'];
    return ids.flatMap((id) => this.todos().filter((a) => a.article.id === id));
  });
  readonly filtroInvalido = computed(() => !!this.capituloId() && !this.capitulo());

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.busqueda.set(params.get('q') ?? '');
      this.capituloId.set(params.get('capitulo') ?? '');
      this.articuloId.set(params.get('articulo') ?? '');
      if (this.articuloId()) this.enfocarArticulo();
    });
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.service
      .obtener()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (documento) => {
          this.documento.set(documento);
          this.cargando.set(false);
          if (this.articuloId()) this.enfocarArticulo();
        },
        error: () => {
          this.cargando.set(false);
          this.error.set(true);
        },
      });
  }

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.articuloId.set('');
    this.actualizarUrl(true);
  }

  elegirCapitulo(id: string): void {
    this.capituloId.set(id);
    this.articuloId.set('');
    this.actualizarUrl();
  }

  limpiar(): void {
    this.busqueda.set('');
    this.capituloId.set('');
    this.articuloId.set('');
    this.actualizarUrl();
  }

  abrirArticulo(id: string): void {
    this.articuloId.set(id);
    this.actualizarUrl();
  }

  volver(): void {
    this.articuloId.set('');
    this.actualizarUrl();
  }

  puedeAbrir(articulo: ArticuloManual): boolean {
    return !articulo.permission || this.session.hasPermission(articulo.permission);
  }

  private actualizarUrl(replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: this.busqueda() || null,
        capitulo: this.capituloId() || null,
        articulo: this.articuloId() || null,
      },
      replaceUrl,
    });
  }

  private enfocarArticulo(): void {
    afterNextRender(
      () => {
        const titulo = this.tituloArticulo()?.nativeElement;
        titulo?.focus({ preventScroll: true });
        titulo?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      },
      { injector: this.injector },
    );
  }
}
