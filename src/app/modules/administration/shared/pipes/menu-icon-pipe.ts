import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'menuIcon',
})
export class MenuIconPipe implements PipeTransform {

  transform(value: unknown, ...args: unknown[]): unknown {
    return null;
  }

}
