package com.pulsefit.attendance_service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/attendance")
public class AttendanceController {

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private MemberClient memberClient;

    @PostMapping("/checkin/{memberId}")
    public ResponseEntity<?> checkIn(@PathVariable Long memberId) {
        // Call Member Service to verify the member exists and get their details
        MemberDTO member;
        try {
            member = memberClient.getMemberById(memberId);
        } catch (Exception e) {
            return ResponseEntity.status(404).body(Map.of("error", "Member not found in Member Service"));
        }

        AttendanceRecord record = new AttendanceRecord(memberId, LocalDateTime.now());
        attendanceRepository.save(record);

        return ResponseEntity.ok(Map.of(
                "message", "Check-in successful",
                "memberName", member.getName(),
                "memberEmail", member.getEmail(),
                "checkInTime", record.getCheckInTime()
        ));
    }

    @GetMapping
    public List<AttendanceRecord> getAllAttendance() {
        return attendanceRepository.findAll();
    }

    @GetMapping("/member/{memberId}")
    public List<AttendanceRecord> getAttendanceByMember(@PathVariable Long memberId) {
        return attendanceRepository.findByMemberId(memberId);
    }
}