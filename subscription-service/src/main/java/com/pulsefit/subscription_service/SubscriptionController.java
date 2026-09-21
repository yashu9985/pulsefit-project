package com.pulsefit.subscription_service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/subscriptions")
public class SubscriptionController {

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    @GetMapping
    public List<Subscription> getAllSubscriptions() {
        return subscriptionRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Subscription> getSubscriptionById(@PathVariable Long id) {
        return subscriptionRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Subscription createSubscription(@RequestBody Subscription subscription) {
        if (subscription.getStartDate() == null) {
            subscription.setStartDate(LocalDate.now());
        }
        return subscriptionRepository.save(subscription);
    }

    @PutMapping("/{id}/renew")
    public ResponseEntity<Subscription> renewSubscription(@PathVariable Long id, @RequestParam int months) {
        return subscriptionRepository.findById(id)
                .map(sub -> {
                    sub.setExpiryDate(sub.getExpiryDate().plusMonths(months));
                    return ResponseEntity.ok(subscriptionRepository.save(sub));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/status")
    public ResponseEntity<String> checkExpiry(@PathVariable Long id) {
        return subscriptionRepository.findById(id)
                .map(sub -> {
                    boolean expired = sub.getExpiryDate().isBefore(LocalDate.now());
                    return ResponseEntity.ok(expired ? "EXPIRED" : "ACTIVE");
                })
                .orElse(ResponseEntity.notFound().build());
    }
}