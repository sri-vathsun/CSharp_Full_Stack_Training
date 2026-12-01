import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { AvailableCourses } from './available-courses';
import { CourseService } from '../../../admin/courses/course.service';
import { CourseResponse } from '../../../admin/courses/course.models';
import { EnrollmentService } from '../../enrollment.service';

describe('AvailableCourses', () => {
  let component: AvailableCourses;
  let fixture: ComponentFixture<AvailableCourses>;
  let courseService: { getCourses: ReturnType<typeof vi.fn> };
  let enrollmentService: { createEnrollment: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    courseService = {
      getCourses: vi.fn().mockReturnValue(
        of({
          items: [],
          pageNumber: 1,
          pageSize: 9,
          totalRecords: 0,
          totalPages: 0,
        }),
      ),
    };
    enrollmentService = {
      createEnrollment: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AvailableCourses],
      providers: [
        { provide: CourseService, useValue: courseService },
        { provide: EnrollmentService, useValue: enrollmentService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AvailableCourses);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });
  it('should create', () => {
    expect(component).toBeTruthy();
  });
  it('should initialize with default values', () => {
    expect(component.courses()).toEqual([]);
    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
    expect(component.enrollmentError()).toBe('');
    expect(component.processingCourseId()).toBeNull();
    expect(component.pageNumber()).toBe(1);
    expect(component.pageSize()).toBe(9);
    expect(component.totalRecords()).toBe(0);
    expect(component.totalPages()).toBe(0);
  });

  it('should call loadCourses on ngOnInit', () => {
    const loadCoursesSpy = vi.spyOn(component, 'loadCourses');
    component.ngOnInit();
    expect(loadCoursesSpy).toHaveBeenCalledTimes(1);
  });

  it('should load only active courses with available seats', () => {
    const availableCourse: CourseResponse = {
      courseId: 1,
      courseName: 'Angular',
      duration: '8 weeks',
      fees: 100,
      capacity: 10,
      enrolledCount: 7,
      availableSeats: 3,
      isActive: true,
    };
    const fullCourse = { ...availableCourse, courseId: 2, availableSeats: 0 };
    const inactiveCourse = { ...availableCourse, courseId: 3, isActive: false };
    courseService.getCourses.mockReturnValue(
      of({
        items: [availableCourse, fullCourse, inactiveCourse],
        pageNumber: 1,
        pageSize: 9,
        totalRecords: 3,
        totalPages: 1,
      }),
    );

    component.loadCourses();

    expect(courseService.getCourses).toHaveBeenCalledWith(1, 9, { isActive: true });
    expect(component.courses()).toEqual([availableCourse]);
    expect(component.totalRecords()).toBe(3);
    expect(component.totalPages()).toBe(1);
    expect(component.isLoading()).toBe(false);
  });

  it('should show a server error when loading courses fails', () => {
    courseService.getCourses.mockReturnValue(
      throwError(() => new HttpErrorResponse({ error: { detail: 'Course service unavailable' } })),
    );

    component.loadCourses();

    expect(component.errorMessage()).toBe('Course service unavailable');
    expect(component.isLoading()).toBe(false);
  });

  it('should enroll in a course and refresh the available courses', () => {
    const course: CourseResponse = {
      courseId: 1,
      courseName: 'Angular',
      duration: '8 weeks',
      fees: 100,
      capacity: 10,
      enrolledCount: 7,
      availableSeats: 3,
      isActive: true,
    };
    enrollmentService.createEnrollment.mockReturnValue(
      of({
        enrollmentId: 5,
        studentId: 2,
        studentName: 'Student',
        studentEmail: 'student@example.com',
        courseId: course.courseId,
        courseName: course.courseName,
        enrolledAt: '2026-01-01',
        status: 1,
      }),
    );
    courseService.getCourses.mockClear();

    component.enroll(course);

    expect(enrollmentService.createEnrollment).toHaveBeenCalledWith({ courseId: 1 });
    expect(component.successMessage()).toBe('You have successfully enrolled in Angular.');
    expect(component.processingCourseId()).toBeNull();
    expect(courseService.getCourses).toHaveBeenCalledTimes(1);
  });

  it('should not submit enrollment for a course with no seats', () => {
    component.enroll({
      courseId: 1,
      courseName: 'Angular',
      duration: '8 weeks',
      fees: 100,
      capacity: 10,
      enrolledCount: 10,
      availableSeats: 0,
      isActive: true,
    });

    expect(enrollmentService.createEnrollment).not.toHaveBeenCalled();
  });
});
