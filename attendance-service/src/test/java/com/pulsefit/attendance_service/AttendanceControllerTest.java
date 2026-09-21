package com.pulsefit.attendance_service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AttendanceControllerTest {

    @Mock
    private AttendanceRepository attendanceRepository;

    @Mock
    private MemberClient memberClient;

    @InjectMocks
    private AttendanceController attendanceController;

    @Test
    void checkIn_shouldSucceed_whenMemberExists() {
        Long memberId = 1L;
        MemberDTO member = new MemberDTO();
        member.setId(memberId);
        member.setName("Yashu");
        member.setEmail("yashu@example.com");

        when(memberClient.getMemberById(memberId)).thenReturn(member);
        when(attendanceRepository.save(any(AttendanceRecord.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ResponseEntity<?> response = attendanceController.checkIn(memberId);

        assertTrue(response.getStatusCode().is2xxSuccessful());
        verify(attendanceRepository, times(1)).save(any(AttendanceRecord.class));
    }

    @Test
    void checkIn_shouldReturn404_whenMemberNotFound() {
        Long memberId = 999L;
        when(memberClient.getMemberById(memberId)).thenThrow(new RuntimeException("Not found"));

        ResponseEntity<?> response = attendanceController.checkIn(memberId);

        assertEquals(404, response.getStatusCode().value());
        verify(attendanceRepository, never()).save(any(AttendanceRecord.class));
    }
}