import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { MyEnrollments } from './my-enrollments';
import { EnrollmentService } from '../../enrollment.service';

describe('MyEnrollments', () => {
  let component: MyEnrollments;
  let fixture: ComponentFixture<MyEnrollments>;
  let enrollmentService: { getMyEnrollments: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    enrollmentService = {
      getMyEnrollments: vi.fn().mockReturnValue(
        of({
          items: [],
          pageNumber: 1,
          pageSize: 10,
          totalRecords: 0,
          totalPages: 0,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [MyEnrollments],
      providers: [{ provide: EnrollmentService, useValue: enrollmentService }],
    }).compileComponents();

    fixture = TestBed.createComponent(MyEnrollments);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });
  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.enrollments()).toEqual([]);
    expect(component.errorMessage()).toBe('');
    expect(component.pageNumber()).toBe(1);
    expect(component.pageSize()).toBe(10);
    expect(component.totalRecords()).toBe(0);
    expect(component.totalPages()).toBe(0);
  });

  it('should call loadEnrollments on ngOnInit', () => {
    const loadEnrollmentsSpy = vi.spyOn(component, 'loadEnrollments');
    component.ngOnInit();
    expect(loadEnrollmentsSpy).toHaveBeenCalledTimes(1);
  });
  it('should load enrollments and update pagination details', () => {
    const enrollment = {
      enrollmentId: 1,
      studentId: 2,
      studentName: 'Student',
      studentEmail: 'student@example.com',
      courseId: 3,
      courseName: 'Angular',
      enrolledAt: '2026-01-01',
      status: 1,
    };
    enrollmentService.getMyEnrollments.mockReturnValue(
      of({
        items: [enrollment],
        pageNumber: 1,
        pageSize: 10,
        totalRecords: 11,
        totalPages: 2,
      }),
    );

    component.loadEnrollments();

    expect(enrollmentService.getMyEnrollments).toHaveBeenCalledWith(1, 10);
    expect(component.enrollments()).toEqual([enrollment]);
    expect(component.totalRecords()).toBe(11);
    expect(component.totalPages()).toBe(2);
    expect(component.isLoading()).toBe(false);
  });

  it('should show an error when loading enrollments fails', () => {
    enrollmentService.getMyEnrollments.mockReturnValue(
      throwError(() => new HttpErrorResponse({ error: { detail: 'Unable to reach server' } })),
    );

    component.loadEnrollments();

    expect(component.errorMessage()).toBe('Unable to reach server');
    expect(component.isLoading()).toBe(false);
  });

  it('should load the next page only when another page exists', () => {
    const loadEnrollmentsSpy = vi.spyOn(component, 'loadEnrollments');
    component.totalPages.set(2);

    component.nextPage();

    expect(component.pageNumber()).toBe(2);
    expect(loadEnrollmentsSpy).toHaveBeenCalledTimes(1);
    expect(enrollmentService.getMyEnrollments).toHaveBeenCalledWith(2, 10);
  });

  it('should return the correct label for enrollment status', () => {
    expect(component.statusLabel(1)).toBe('Active');
    expect(component.statusLabel(2)).toBe('Cancelled');
  });
});
