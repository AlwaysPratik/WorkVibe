package com.jobhub.jobhub.config;

import com.jobhub.jobhub.entity.Company;
import com.jobhub.jobhub.entity.Job;
import com.jobhub.jobhub.entity.JobType;
import com.jobhub.jobhub.entity.User;
import com.jobhub.jobhub.repository.CompanyRepository;
import com.jobhub.jobhub.repository.JobRepository;
import com.jobhub.jobhub.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Seeds curated Bengaluru jobs (by domain) with external apply links on startup.
 */
@Component
public class BengaluruJobSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(BengaluruJobSeeder.class);

    private final JobRepository jobRepository;
    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public BengaluruJobSeeder(
            JobRepository jobRepository,
            CompanyRepository companyRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.jobRepository = jobRepository;
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        try {
            ClassPathResource resource = new ClassPathResource("data/bengaluru-jobs.tsv");
            if (!resource.exists()) {
                log.warn("Curated jobs resource not found: data/bengaluru-jobs.tsv");
                return;
            }

            List<SeedJobRow> rows = new ArrayList<>();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (line.isBlank()) continue;
                    String[] parts = line.split("\t", -1);
                    if (parts.length >= 4) {
                        String added = parts.length >= 5 ? parts[4] : "";
                        boolean fresher = parts.length >= 6 && "Fresher".equals(parts[5].trim());
                        rows.add(new SeedJobRow(parts[0], parts[1], parts[2], parts[3], added, fresher));
                    }
                }
            }
            if (rows.isEmpty()) {
                return;
            }

            User curatedRecruiter = userRepository.findByEmail("talent@workvibe.com")
                    .orElseGet(() -> {
                        User u = new User();
                        u.setName("WorkVibe Curated");
                        u.setEmail("talent@workvibe.com");
                        u.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
                        u.setRole("RECRUITER");
                        u.setLocation("Bengaluru, India");
                        u.setBio("Curated Bengaluru opportunities across engineering, AI, cloud, product, design, and operations.");
                        return userRepository.save(u);
                    });

            Map<String, Company> companiesByName = new HashMap<>();
            for (Company c : companyRepository.findAll()) {
                if (c.getName() != null) {
                    companiesByName.put(c.getName().trim().toLowerCase(), c);
                }
            }

            Map<String, Job> jobsByUrl = new HashMap<>();
            for (Job existing : jobRepository.findAll()) {
                if (existing.getApplyUrl() != null && !existing.getApplyUrl().isBlank()) {
                    jobsByUrl.put(existing.getApplyUrl().trim(), existing);
                }
            }

            List<Job> toSave = new ArrayList<>();
            for (SeedJobRow row : rows) {
                if (row.applyUrl() == null || row.applyUrl().isBlank()) {
                    continue;
                }

                Job existing = jobsByUrl.get(row.applyUrl().trim());
                if (existing != null) {
                    if (row.fresher() && Objects.equals(existing.getRecruiterId(), curatedRecruiter.getId())
                            && !"Fresher".equals(existing.getExperienceLevel())) {
                        existing.setExperienceLevel("Fresher");
                    }
                    continue;
                }

                String companyKey = row.company().trim().toLowerCase();
                Company company = companiesByName.get(companyKey);
                if (company == null) {
                    company = new Company();
                    company.setName(row.company().trim());
                    company.setIndustry(row.domain());
                    company.setLocation("Bengaluru, India");
                    company.setDescription("Hiring in Bengaluru across " + row.domain() + " roles on WorkVibe.");
                    company.setRecruiterId(curatedRecruiter.getId());
                    company = companyRepository.save(company);
                    companiesByName.put(companyKey, company);
                }

                Job job = new Job();
                job.setTitle(row.role().trim());
                job.setCompanyName(company.getName());
                job.setCompanyId(company.getId());
                job.setDomain(row.domain().trim());
                job.setApplyUrl(row.applyUrl().trim());
                job.setLocation("Bengaluru, India");
                job.setJobType(inferJobType(row.role(), row.domain()));
                job.setExperienceLevel(row.fresher() ? "Fresher" : inferExperienceLevel(row.role(), row.domain()));
                if (row.fresher()) {
                    job.setSkills("");
                } else {
                    double[] salaryRange = inferSalaryRange(job.getExperienceLevel(), job.getJobType());
                    job.setSalaryMin(salaryRange[0]);
                    job.setSalaryMax(salaryRange[1]);
                    job.setSkills(inferSkills(row.role(), row.domain()));
                }
                job.setDescription(buildDescription(row));
                job.setRecruiterId(curatedRecruiter.getId());

                toSave.add(job);
                jobsByUrl.put(row.applyUrl().trim(), job);
            }

            if (!toSave.isEmpty()) {
                jobRepository.saveAll(toSave);
                log.info("Seeded {} curated Bengaluru jobs across domains.", toSave.size());
            }
        } catch (Exception e) {
            log.error("Failed to seed curated Bengaluru jobs", e);
        }
    }

    private JobType inferJobType(String role, String domain) {
        String combined = (role + " " + domain).toLowerCase();
        if (combined.contains("intern") || combined.contains("apprentice") || combined.contains("trainee")) {
            return JobType.INTERNSHIP;
        }
        if (combined.contains("contract")) {
            return JobType.CONTRACT;
        }
        return JobType.FULL_TIME;
    }

    private String inferExperienceLevel(String role, String domain) {
        String lower = role.toLowerCase();
        if (lower.contains("intern") || lower.contains("fresher") || lower.contains("apprentice") || lower.contains("trainee")) {
            return "Fresher";
        }
        if (lower.contains("principal") || lower.contains("staff") || lower.contains("director") || lower.contains("head") || lower.contains("vp") || lower.contains("lead") || lower.contains("manager") || lower.contains("architect")) {
            return "5+ Years";
        }
        if (lower.contains("senior") || lower.contains("sr.") || lower.contains("sr ") || lower.contains(" iii") || lower.contains(" ii") || lower.contains("sde 2") || lower.contains("sde2")) {
            return "2-5 Years";
        }
        if (domain != null && domain.toLowerCase().contains("internships")) {
            return "Fresher";
        }
        return "0-2 Years";
    }

    private double[] inferSalaryRange(String experienceLevel, JobType jobType) {
        if (jobType == JobType.INTERNSHIP) {
            return new double[]{300000.0, 600000.0};
        }
        return switch (experienceLevel) {
            case "Fresher" -> new double[]{500000.0, 900000.0};
            case "2-5 Years" -> new double[]{1400000.0, 2600000.0};
            case "5+ Years" -> new double[]{2800000.0, 5000000.0};
            default -> new double[]{800000.0, 1500000.0};
        };
    }

    private String inferSkills(String role, String domain) {
        String lower = (role + " " + domain).toLowerCase();
        Set<String> skills = new LinkedHashSet<>();

        if (lower.contains("java") || lower.contains("spring")) skills.addAll(List.of("Java", "Spring Boot", "REST APIs"));
        if (lower.contains("python")) skills.add("Python");
        if (lower.contains("react") || lower.contains("frontend") || lower.contains("ui") || lower.contains("web")) skills.addAll(List.of("React", "JavaScript", "TypeScript"));
        if (lower.contains("android") || lower.contains("ios") || lower.contains("mobile")) skills.addAll(List.of("Mobile Development", "Kotlin", "Swift"));
        if (lower.contains("data") || lower.contains("ai") || lower.contains("ml") || lower.contains("machine learning")) skills.addAll(List.of("Python", "SQL", "Machine Learning"));
        if (lower.contains("cloud") || lower.contains("devops") || lower.contains("sre") || lower.contains("security")) skills.addAll(List.of("AWS", "Kubernetes", "Docker"));
        if (lower.contains("product") || lower.contains("project")) skills.addAll(List.of("Product Strategy", "Agile", "Roadmapping"));
        if (lower.contains("sales") || lower.contains("marketing") || lower.contains("growth")) skills.addAll(List.of("B2B Sales", "Growth Marketing", "CRM"));
        if (lower.contains("design") || lower.contains("ux")) skills.addAll(List.of("Figma", "UI/UX Design", "Design Systems"));
        if (lower.contains("finance") || lower.contains("accounting")) skills.addAll(List.of("Financial Analysis", "FP&A", "Excel"));
        if (lower.contains("hr") || lower.contains("talent") || lower.contains("recruit")) skills.addAll(List.of("Talent Acquisition", "HR Operations", "Stakeholder Management"));
        if (lower.contains("hardware") || lower.contains("rtl") || lower.contains("asic") || lower.contains("embedded") || lower.contains("firmware")) skills.addAll(List.of("Embedded Systems", "C/C++", "Verilog"));

        if (skills.isEmpty()) {
            skills.addAll(List.of(domain != null ? domain : "Problem Solving", "Communication", "Bengaluru Onsite/Hybrid"));
        }
        return String.join(", ", skills);
    }

    private String buildDescription(SeedJobRow row) {
        String addedNote = (row.added() != null && !row.added().isBlank()) ? " (Curated on " + row.added() + ")" : "";
        return String.format(
                "%s is hiring for %s in Bengaluru, India under the %s domain%s.\n\n" +
                "Use the Apply link on this page to see the source listing and application details.",
                row.company(), row.role(), row.domain(), addedNote
        );
    }

    private record SeedJobRow(String company, String role, String domain, String applyUrl, String added, boolean fresher) {
    }
}
