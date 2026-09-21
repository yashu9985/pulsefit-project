package com.pulsefit.subscription_service;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "subscriptions")
public class Subscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long memberId;
    private String planType;   // e.g. "MONTHLY", "QUARTERLY", "ANNUAL"
    private LocalDate startDate;
    private LocalDate expiryDate;

    public Subscription() {}

    public Subscription(Long memberId, String planType, LocalDate startDate, LocalDate expiryDate) {
        this.memberId = memberId;
        this.planType = planType;
        this.startDate = startDate;
        this.expiryDate = expiryDate;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getMemberId() { return memberId; }
    public void setMemberId(Long memberId) { this.memberId = memberId; }

    public String getPlanType() { return planType; }
    public void setPlanType(String planType) { this.planType = planType; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getExpiryDate() { return expiryDate; }
    public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }
}