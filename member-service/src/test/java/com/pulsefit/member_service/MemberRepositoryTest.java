package com.pulsefit.member_service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
public class MemberRepositoryTest {

    @Autowired
    private MemberRepository memberRepository;

    @Test
    void shouldSaveAndRetrieveMember() {
        Member member = new Member("Test User", "test@example.com", "1234567890");
        Member saved = memberRepository.save(member);

        assertNotNull(saved.getId());

        Optional<Member> found = memberRepository.findById(saved.getId());
        assertTrue(found.isPresent());
        assertEquals("Test User", found.get().getName());
        assertEquals("test@example.com", found.get().getEmail());
    }

    @Test
    void shouldReturnEmptyWhenMemberNotFound() {
        Optional<Member> found = memberRepository.findById(9999L);
        assertFalse(found.isPresent());
    }
}