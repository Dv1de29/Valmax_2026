package com.example.backend.common.dev;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.leaderboard.XpService;
import com.example.backend.map.MapDropService;
import com.example.backend.map.MapLocationRepository;
import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.squad.Squad;
import com.example.backend.squad.SquadInvite;
import com.example.backend.squad.SquadInviteRepository;
import com.example.backend.squad.SquadMemberRepository;
import com.example.backend.squad.SquadRepository;
import com.example.backend.task.ActivityTask;
import com.example.backend.task.ActivityTaskRepository;
import com.example.backend.task.PopBattleTask;
import com.example.backend.task.PopBattleTaskRepository;
import com.example.backend.task.QrCodeTask;
import com.example.backend.task.QrCodeTaskRepository;
import com.example.backend.task.Task;
import com.example.backend.task.dto.QrTaskCodeResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserRole;

/**
 * Creates dev accounts so the app can be logged into (and has people to befriend) right away:
 * {@code demo@valmax.dev} plus 10 sample profiles, all with password {@value #DEMO_PASSWORD}.
 *
 * <p>Each account is created only if its email doesn't exist yet, so it's safe on every start
 * and new entries added here appear in existing dev databases. Enabled by
 * {@code app.dev-seed.enabled=true} (local dev only; set it to false anywhere else).
 */
@Component
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    public static final String DEMO_EMAIL = "demo@valmax.dev";
    public static final String ADMIN_EMAIL = "admin@valmax.dev";
    public static final String DEMO_PASSWORD = "password123";
    private static final String EMAIL_DOMAIN = "@valmax.dev";

    /** Login emails are {@code <username>@valmax.dev}. */
    static final List<SeedProfile> PROFILES = List.of(
            new SeedProfile("admin", "Festival Admin", UserRole.ADMIN),
            new SeedProfile("demo", "Demo User"),
            new SeedProfile("alex.rivera", "Alex Rivera"),
            new SeedProfile("maya_chen", "Maya Chen"),
            new SeedProfile("jordan.lee", "Jordan Lee"),
            new SeedProfile("sam_okafor", "Sam Okafor"),
            new SeedProfile("noor.haddad", "Noor Haddad"),
            new SeedProfile("luca.rossi", "Luca Rossi"),
            new SeedProfile("ioana.pop", "Ioana Pop"),
            new SeedProfile("kai_nakamura", "Kai Nakamura"),
            new SeedProfile("zoe.martin", "Zoe Martin"),
            new SeedProfile("andrei.ionescu", "Andrei Ionescu"),
            // Stand staff: ADMIN, so it can redeem vouchers (POST /api/vouchers/redeem).
            new SeedProfile("store.staff", "Store Staff", UserRole.ADMIN));

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    /** Demo's squad: demo leads, these join (all must be in {@link #PROFILES}). */
    static final String DEMO_SQUAD_NAME = "Valmax Squad";
    static final List<String> DEMO_SQUAD_MEMBERS = List.of("alex.rivera", "maya_chen", "jordan.lee");
    private static final String DEMO_SQUAD_CODE = "DEMO42";
    /** Gets a pending invite to demo's squad, to show the invites list on Profile. */
    static final String DEMO_INVITEE = "sam_okafor";

    /** The organizers; tasks will belong to it. Its staff accounts must be in {@link #PROFILES}. */
    static final String ORGANIZATION_NAME = "Valmax Festival";
    private static final String ORGANIZATION_DESCRIPTION = "The team running the Valmax festival.";
    static final List<String> ORGANIZATION_MEMBERS = List.of("andrei.ionescu", "ioana.pop");

    /**
     * QR tasks of the organization above, for any player. Their links are logged on every start, and
     * the app shows their QRs in Developer menu → Task QR codes.
     */
    static final List<DemoTask> DEMO_QR_TASKS = List.of(
            new DemoTask("Find the hidden Valmax sign", 150,
                    "Scan the QR code on the hidden Valmax sign near the main stage.", "B"),
            new DemoTask("Check in at Nibiru Arena", 150,
                    "Scan the code at the Arena gate to log your first main-stage visit.", "A"),
            new DemoTask("Check in at the Space Theatre", 150,
                    "Scan the code at the entrance of Nibiru Space Theatre.", "I"),
            new DemoTask("Tour the Museum of Planets", 150,
                    "Walk the planet trail and scan the code at Saturn, the last stop.", "G"),
            new DemoTask("Spot the Costinesti shipwreck", 150,
                    "Find the Epava from the beach and scan the code on the lookout sign.", "epava"));

    private final UserRepository users;
    private final OrganizationRepository organizations;
    private final SquadRepository squads;
    private final SquadMemberRepository squadMembers;
    private final SquadInviteRepository squadInvites;
    private final QrCodeTaskRepository qrTasks;
    private final ActivityTaskRepository activities;
    private final PopBattleTaskRepository popBattles;
    private final MapLocationRepository mapLocations;
    private final DevQuestSeeder questSeeder;
    private final DevHearingSeeder hearingSeeder;
    private final TaskTypeCheckFix taskTypeCheck;
    private final XpService xp;
    private final MapDropService mapDrops;
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
            UserRepository users,
            SquadRepository squads,
            SquadMemberRepository squadMembers,
            SquadInviteRepository squadInvites,
            OrganizationRepository organizations,
            QrCodeTaskRepository qrTasks,
            ActivityTaskRepository activities,
            PopBattleTaskRepository popBattles,
            MapLocationRepository mapLocations,
            TaskTypeCheckFix taskTypeCheck,
            XpService xp,
            MapDropService mapDrops,
            DevQuestSeeder questSeeder,
            DevHearingSeeder hearingSeeder,
            PasswordEncoder passwordEncoder) {
        this.users = users;
        this.organizations = organizations;
        this.squads = squads;
        this.squadMembers = squadMembers;
        this.squadInvites = squadInvites;
        this.qrTasks = qrTasks;
        this.activities = activities;
        this.popBattles = popBattles;
        this.mapLocations = mapLocations;
        this.taskTypeCheck = taskTypeCheck;
        this.xp = xp;
        this.mapDrops = mapDrops;
        this.questSeeder = questSeeder;
        this.hearingSeeder = hearingSeeder;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedAccounts();
        seedDemoSquad();
        seedDemoInvite();
        seedOrganization();
        seedDemoProgress();
        seedLeaderboard();
        taskTypeCheck.dropOutdatedCheck(); // before saving a kind of task an older dev database doesn't allow
        questSeeder.renameOldTasks(); // before seeding, so renamed demo tasks aren't created twice
        seedDemoQrTasks();
        seedDemoActivities();
        seedDemoPopBattles();
        hearingSeeder.seed(ORGANIZATION_NAME);
        mapDrops.placeSeedDrops();
        questSeeder.seed(ORGANIZATION_NAME);
    }

    /** Creates {@link #DEMO_QR_TASKS} for the organizers if missing, and logs their QR links. */
    private void seedDemoQrTasks() {
        Organization organization = organizations.findByName(ORGANIZATION_NAME).orElse(null);
        if (organization == null) {
            return;
        }
        for (DemoTask demo : DEMO_QR_TASKS) {
            QrCodeTask task = qrTasks.findByTitle(demo.title()).orElseGet(() -> {
                QrCodeTask created = new QrCodeTask(demo.title(), demo.points(), organization);
                created.setDescription(demo.description());
                log.info("Dev seed: created QR task '{}'", demo.title());
                return qrTasks.save(created);
            });
            placeOnMap(task, demo.pinId());
            log.info("Dev seed: QR task '{}' link: {}{}", demo.title(), QrTaskCodeResponse.LINK_PREFIX, task.getQrToken());
        }
    }

    /** {@code pinId}: the map pin it happens at (see {@code MapLocationSync}). */
    record DemoTask(String title, int points, String description, String pinId) {
    }

    /**
     * Puts a demo task on its map pin, also for tasks an older dev database already has. Leaves a place
     * someone chose alone, and skips a pin the map no longer has.
     */
    private void placeOnMap(Task task, String pinId) {
        if (task.getLocation() == null) {
            mapLocations.findByPinId(pinId).ifPresent(task::setLocation);
        }
    }

    static final String DANCE_BATTLE_TITLE = "Dance battle at the Eclipse Music Spot";
    static final String DANCE_BATTLE_DESCRIPTION =
            "Join a dance battle at the Eclipse Music Spot; a staff member there scans your QR.";

    /** Activities of the organization above; its members (andrei.ionescu, ioana.pop) confirm them. */
    static final List<DemoTask> DEMO_ACTIVITIES = List.of(
            new DemoTask(DANCE_BATTLE_TITLE, 200, DANCE_BATTLE_DESCRIPTION, "R"),
            new DemoTask("Silent disco workshop", 120,
                    "Finish the 20-minute silent disco workshop and show your QR to the host.", "T"),
            new DemoTask("Finish a kart lap", 250,
                    "Complete one full lap of the neon kart track at Hype Play; the track crew confirms it.", "E"),
            new DemoTask("Ride the Ferris wheel", 200,
                    "Take a full turn on Roata Panoramica and show your QR at the exit.", "H"),
            new DemoTask("Fly the Lidl zipline", 300,
                    "Ride Tiroliana Lidl from the tower to the landing; staff at the landing scan you.", "J"),
            new DemoTask("Win at the game booths", 200,
                    "Win any prize at the Parc de Distractii game booths and show your QR to the booth host.", "F"),
            new DemoTask("Play a padel rally", 150,
                    "Play a 10-shot rally on the Lidl padel courts; the court host confirms it.", "P"),
            new DemoTask("Skate three laps", 200,
                    "Skate three laps of the Energy Games roller rink, then show your QR at the rink desk.", "Q"));

    /** Pop-battle variants of the organization above: name, target taps, seconds, points. No map place: played anywhere. */
    record DemoPopBattle(String title, int targetTaps, int durationSeconds, int points, String description) {
    }

    static final List<DemoPopBattle> DEMO_POP_BATTLES = List.of(
            new DemoPopBattle("Quick pop", 50, 10, 100, "First to 50 pops, or most pops in 10 seconds."),
            new DemoPopBattle("Pop marathon", 150, 30, 250, "First to 150 pops, or most pops in 30 seconds."));

    /** Creates {@link #DEMO_POP_BATTLES} for the organizers if missing. */
    private void seedDemoPopBattles() {
        Organization organization = organizations.findByName(ORGANIZATION_NAME).orElse(null);
        if (organization == null) {
            return;
        }
        for (DemoPopBattle demo : DEMO_POP_BATTLES) {
            if (popBattles.findByTitle(demo.title()).isEmpty()) {
                PopBattleTask created = new PopBattleTask(demo.title(), demo.points(), organization,
                        demo.targetTaps(), demo.durationSeconds());
                created.setDescription(demo.description());
                popBattles.save(created);
                log.info("Dev seed: created pop battle '{}'", demo.title());
            }
        }
    }

    /** Creates {@link #DEMO_ACTIVITIES} for the organizers if missing. */
    private void seedDemoActivities() {
        Organization organization = organizations.findByName(ORGANIZATION_NAME).orElse(null);
        if (organization == null) {
            return;
        }
        for (DemoTask demo : DEMO_ACTIVITIES) {
            ActivityTask activity = activities.findByTitle(demo.title()).orElseGet(() -> {
                ActivityTask created = new ActivityTask(demo.title(), demo.points(), organization);
                created.setDescription(demo.description());
                log.info("Dev seed: created activity '{}'", demo.title());
                return activities.save(created);
            });
            placeOnMap(activity, demo.pinId());
        }
    }

    /** Demo's XP and hype for Home's hero card, until tasks award them. Only while demo still has none. */
    static final int DEMO_XP = 2340;
    static final int DEMO_HYPE = 3;

    /**
     * XP for the sample players, so both leaderboards have people on them. Only for players still at 0 XP, so
     * it happens once; it counts for the day it's seeded (today's board on a fresh database).
     */
    static final Map<String, Integer> LEADERBOARD_XP = Map.of(
            "alex.rivera", 3120, "maya_chen", 2890, "jordan.lee", 1750, "sam_okafor", 1420, "noor.haddad", 980,
            "luca.rossi", 760, "kai_nakamura", 540, "zoe.martin", 310);

    private void seedLeaderboard() {
        LEADERBOARD_XP.forEach((username, amount) -> users.findByUsername(username)
                .filter(player -> player.getXp() == 0)
                .ifPresent(player -> xp.award(player, amount, Instant.now())));
    }

    private void seedDemoProgress() {
        users.findByEmail(DEMO_EMAIL)
                .filter(demo -> demo.getXp() == 0)
                .ifPresent(demo -> {
                    xp.award(demo, DEMO_XP, Instant.now());
                    demo.setHypeLevel(DEMO_HYPE);
                    log.info("Dev seed: gave {} {} XP and hype {}", DEMO_EMAIL, DEMO_XP, DEMO_HYPE);
                });
    }

    private void seedAccounts() {
        List<SeedProfile> missing = PROFILES.stream()
                .filter(profile -> !users.existsByEmail(profile.email()))
                .toList();
        if (missing.isEmpty()) {
            return;
        }
        // Same password for all, so hash it once (BCrypt is deliberately slow).
        String passwordHash = passwordEncoder.encode(DEMO_PASSWORD);
        missing.forEach(profile -> {
            User user = new User(profile.email(), profile.username(), passwordHash, profile.displayName());
            user.setAdmin(profile.role() == UserRole.ADMIN);
            users.save(user);
        });
        log.info("Dev seed: created {} account(s) ({}, …), password {}",
                missing.size(), missing.get(0).email(), DEMO_PASSWORD);
    }

    /**
     * Puts demo in a 4-person squad (join code {@value #DEMO_SQUAD_CODE}) so the Profile squad card
     * has something to show. Skipped if demo is already in a squad or the code is taken;
     * members already in another squad are left out.
     */
    private void seedDemoSquad() {
        User demo = users.findByEmail(DEMO_EMAIL).orElse(null);
        if (demo == null || squadMembers.existsByUserId(demo.getId()) || squads.existsByJoinCode(DEMO_SQUAD_CODE)) {
            return;
        }
        Squad squad = new Squad(DEMO_SQUAD_NAME, DEMO_SQUAD_CODE, demo);
        DEMO_SQUAD_MEMBERS.stream()
                .map(users::findByUsername)
                .flatMap(Optional::stream)
                .filter(user -> !squadMembers.existsByUserId(user.getId()))
                .forEach(squad::addMember);
        squads.save(squad);
        log.info("Dev seed: created squad '{}' (code {}) with {} members",
                DEMO_SQUAD_NAME, DEMO_SQUAD_CODE, squad.getMembers().size());
    }

    /** Invites {@value #DEMO_INVITEE} to demo's squad (from demo) unless they're in a squad or invited. */
    private void seedDemoInvite() {
        Squad squad = squads.findByJoinCode(DEMO_SQUAD_CODE).orElse(null);
        User invitee = users.findByUsername(DEMO_INVITEE).orElse(null);
        if (squad == null || invitee == null || squad.isFull()
                || squadMembers.existsByUserId(invitee.getId())
                || squadInvites.existsBySquadIdAndInviteeId(squad.getId(), invitee.getId())) {
            return;
        }
        squadInvites.save(new SquadInvite(squad, invitee, squad.getLeader()));
        log.info("Dev seed: invited @{} to '{}'", DEMO_INVITEE, squad.getName());
    }

    /**
     * Creates the festival organizers' organization ({@value #ORGANIZATION_NAME}) if missing and
     * puts {@link #ORGANIZATION_MEMBERS} in it, unless they already belong to an organization.
     */
    private void seedOrganization() {
        Organization organization = organizations.findByName(ORGANIZATION_NAME).orElseGet(() -> {
            Organization created = new Organization(ORGANIZATION_NAME);
            created.setDescription(ORGANIZATION_DESCRIPTION);
            log.info("Dev seed: created organization '{}'", ORGANIZATION_NAME);
            return organizations.save(created);
        });
        ORGANIZATION_MEMBERS.stream()
                .map(users::findByUsername)
                .flatMap(Optional::stream)
                .filter(user -> user.getOrganization() == null)
                .forEach(user -> {
                    user.setOrganization(organization);
                    log.info("Dev seed: added @{} to '{}'", user.getUsername(), ORGANIZATION_NAME);
                });
    }

    /**
     * {@code role} is {@code USER} or {@code ADMIN}; {@code ORGANIZATION_MEMBER} comes from
     * {@link #ORGANIZATION_MEMBERS} instead (see {@code User.setOrganization}).
     */
    record SeedProfile(String username, String displayName, UserRole role) {
        SeedProfile(String username, String displayName) {
            this(username, displayName, UserRole.USER);
        }
        String email() {
            return username + EMAIL_DOMAIN;
        }
    }
}
