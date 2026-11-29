import { Component, ElementRef, forwardRef, input, output, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface SearchableOption {
  id: string;
  label: string;
  search?: string;
}

const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

@Component({
  selector: 'app-searchable-select',
  standalone: true,
  imports: [MatAutocompleteModule, MatFormFieldModule, MatInputModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SearchableSelect),
      multi: true,
    },
  ],
  template: `
    <mat-form-field appearance="outline">
      <mat-label>{{ label() }}</mat-label>
      <input
        #entrada
        matInput
        type="text"
        [value]="texto() ?? etiqueta(valor())"
        [placeholder]="placeholder()"
        [disabled]="disabled()"
        [matAutocomplete]="opciones"
        (input)="buscar($event)"
        (blur)="onTouched()"
      />
      <mat-autocomplete
        #opciones="matAutocomplete"
        [displayWith]="etiqueta"
        (optionSelected)="seleccionar($event.option.value)"
      >
        @for (opcion of filtradas(); track opcion.id) {
          <mat-option [value]="opcion.id">{{ opcion.label }}</mat-option>
        } @empty {
          <mat-option disabled>Sin coincidencias</mat-option>
        }
      </mat-autocomplete>
    </mat-form-field>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    mat-form-field {
      width: 100%;
    }
  `,
})
export class SearchableSelect implements ControlValueAccessor {
  private readonly entrada = viewChild<ElementRef<HTMLInputElement>>('entrada');
  focus(): void {
    this.entrada()?.nativeElement.focus();
  }
  readonly label = input('');
  readonly placeholder = input('Escribe para buscar...');
  readonly options = input<SearchableOption[]>([]);
  readonly selectionChange = output<string>();
  readonly disabled = signal(false);
  readonly valor = signal('');
  readonly texto = signal<string | null>(null);
  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};
  readonly etiqueta = (id: string): string => this.options().find((o) => o.id === id)?.label ?? '';

  filtradas(): SearchableOption[] {
    const termino = normalizar(this.texto() ?? '');
    return this.options().filter((o) =>
      normalizar(`${o.label} ${o.search ?? ''}`).includes(termino),
    );
  }
  buscar(event: Event): void {
    this.texto.set((event.target as HTMLInputElement).value);
    this.valor.set('');
    this.onChange('');
  }
  seleccionar(id: string): void {
    this.valor.set(id);
    this.texto.set(null);
    this.onChange(id);
    this.selectionChange.emit(id);
    this.onTouched();
  }
  writeValue(value: string | null): void {
    this.valor.set(value ?? '');
    this.texto.set(null);
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }
}
