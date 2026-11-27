import { TestBed } from '@angular/core/testing';
import { SearchableSelect } from './searchable-select';

describe('Selector con búsqueda por teclado', () => {
  it('filtra por nombre o NIT y selecciona una opción con flechas y Enter', async () => {
    const fixture = TestBed.createComponent(SearchableSelect);
    fixture.componentRef.setInput('label', 'Proveedor');
    fixture.componentRef.setInput('options', [
      { id: '1', label: 'Avícola del Norte', search: '900123' },
      { id: '2', label: 'Otro proveedor', search: '800456' },
    ]);
    const onChange = vi.fn();
    fixture.componentInstance.registerOnChange(onChange);
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.focus();
    input.value = 'avicola';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('mat-option')?.textContent).toContain('Avícola del Norte');
    expect(document.querySelectorAll('mat-option').length).toBe(1);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', keyCode: 40, bubbles: true }),
    );
    fixture.detectChanges();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(onChange).toHaveBeenLastCalledWith('1');
    expect(input.value).toBe('Avícola del Norte');
    input.value = '800';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(fixture.componentInstance.filtradas().map((o) => o.id)).toEqual(['2']);
  });
});
