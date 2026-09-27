import { AfterViewInit, Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { Cliente } from './models/cliente.model';
import { ClientesService } from './services/clientes';
import { ClienteFormDialogComponent } from './components/cliente-form-dialog/cliente-form-dialog';
import { SessionService } from '../../../../core/auth/session.service';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [
    AppHeader,
    AppFooter,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
  ],
  templateUrl: './clientes.html',
  styleUrl: './clientes.scss',
})
export class Clientes implements OnInit, AfterViewInit {
  private readonly service = inject(ClientesService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  readonly session = inject(SessionService);
  readonly clientes = signal<Cliente[]>([]);
  readonly dataSource = new MatTableDataSource<Cliente>();
  readonly displayedColumns = [
    'cliente',
    'documento',
    'telefono',
    'facturacion',
    'estado',
    'acciones',
  ];
  loading = false;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit() {
    this.obtenerClientes();
  }
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }
  nombre(cliente: Cliente) {
    return cliente.razonSocial || cliente.nombreComercial || cliente.numeroDocumento;
  }
  obtenerClientes() {
    this.loading = true;
    this.service.getAll().subscribe({
      next: (response) => {
        this.clientes.set(response.data);
        this.dataSource.data = response.data;
        this.loading = false;
      },
      error: (e) => {
        this.loading = false;
        this.snackBar.open(e?.error?.message ?? 'Error cargando clientes', 'Cerrar', {
          duration: 3000,
        });
      },
    });
  }
  filtrar(event: Event) {
    this.dataSource.filter = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }
  abrir(cliente: Cliente | null = null) {
    if (!this.session.hasPermission(cliente ? 'Clientes.Editar' : 'Clientes.Crear')) return;
    this.dialog
      .open(ClienteFormDialogComponent, {
        width: '900px',
        maxWidth: '95vw',
        disableClose: true,
        data: cliente,
      })
      .afterClosed()
      .subscribe((ok) => {
        if (ok) this.obtenerClientes();
      });
  }
  eliminar(cliente: Cliente) {
    if (!this.session.hasPermission('Clientes.Eliminar')) return;
    if (!confirm(`¿Desea eliminar el cliente "${this.nombre(cliente)}"?`)) return;
    this.service.delete(cliente.id).subscribe({
      next: () => {
        this.snackBar.open('Cliente eliminado correctamente', 'Cerrar', { duration: 3000 });
        this.obtenerClientes();
      },
      error: (e) =>
        this.snackBar.open(e?.error?.message ?? 'Error al eliminar el cliente', 'Cerrar', {
          duration: 3000,
        }),
    });
  }
  volver() {
    this.router.navigate(['/maestros']);
  }
}
