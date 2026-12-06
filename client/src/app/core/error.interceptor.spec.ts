import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';

import { errorInterceptor, HANDLES_NOT_FOUND } from './error.interceptor';

describe('errorInterceptor', () => {
  it.each([
    [404, false, 1],
    [404, true, 0],
    [500, true, 1],
    [409, false, 0],
  ])('status %i, caller handles 404: %s, toasts: %i', (status, handles, toasts) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const toast = vi
      .spyOn(TestBed.inject(MatSnackBar), 'open')
      .mockImplementation(() => null as never);

    TestBed.inject(HttpClient)
      .get('/x', { context: new HttpContext().set(HANDLES_NOT_FOUND, handles) })
      .subscribe({ error: () => undefined });
    TestBed.inject(HttpTestingController).expectOne('/x').flush(null, { status, statusText: 'x' });

    expect(toast).toHaveBeenCalledTimes(toasts);
  });
});
