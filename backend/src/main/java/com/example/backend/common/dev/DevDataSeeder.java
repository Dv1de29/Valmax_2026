package com.example.backend.common.dev;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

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
 * Local dev data, so the app can be logged into right away. All accounts use the password
 * {@value #DEV_PASSWORD}:
 * <ul>
 *   <li>10 players ({@link #PLAYERS}) plus {@code admin} and {@code staff}, all {@code <username>@example.com};</li>
 *   <li>2 members per organization ({@link #ORGANIZATIONS}), {@code <username>@<organization>.com}
 *   (e.g. {@code @valmaxfestival.com}).</li>
 * </ul>
 * Plus a squad, XP for both leaderboards, the demo tasks, the hearing check and the seed packages. Everything is
 * created only when missing, so it's safe on every start. Enabled by {@code app.dev-seed.enabled=true} (local
 * dev only). The catalogs (wheel, shop, line-up, package spots) come from {@code CatalogSeeder}, in every
 * environment.
 */
@Component
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    public static final String DEV_PASSWORD = "password123";
    static final String PLAYER_DOMAIN = "example.com";
    public static final String ADMIN_EMAIL = "admin@" + PLAYER_DOMAIN;
    public static final String STAFF_EMAIL = "staff@" + PLAYER_DOMAIN;

    /** Festival-goers, {@code <username>@example.com}. */
    static final List<SeedProfile> PLAYERS = List.of(
            new SeedProfile("alex.rivera", "Alex Rivera"),
            new SeedProfile("maya.chen", "Maya Chen"),
            new SeedProfile("jordan.lee", "Jordan Lee"),
            new SeedProfile("sam.okafor", "Sam Okafor"),
            new SeedProfile("noor.haddad", "Noor Haddad"),
            new SeedProfile("luca.rossi", "Luca Rossi"),
            new SeedProfile("kai.nakamura", "Kai Nakamura"),
            new SeedProfile("zoe.martin", "Zoe Martin"),
            new SeedProfile("elena.petrescu", "Elena Petrescu"),
            new SeedProfile("mihai.dobre", "Mihai Dobre"));

    /** The admin and the stand staff (ADMIN, so it can redeem vouchers), also {@code @example.com}. */
    static final List<SeedProfile> STAFF = List.of(
            new SeedProfile("admin", "Festival Admin", PLAYER_DOMAIN, UserRole.ADMIN),
            new SeedProfile("staff", "Store Staff", PLAYER_DOMAIN, UserRole.ADMIN));

    /** The organizers (their staff confirm activities) and the sponsor; tasks belong to them. */
    static final String ORGANIZATION_NAME = "Valmax Festival";
    static final String SPONSOR_NAME = "Nova Fizz";
    static final List<SeedOrganization> ORGANIZATIONS = List.of(
            new SeedOrganization(ORGANIZATION_NAME, "The team running the Valmax festival.", false, List.of(
                    new SeedProfile("andrei.ionescu", "Andrei Ionescu"), new SeedProfile("ioana.pop", "Ioana Pop"))),
            new SeedOrganization(SPONSOR_NAME, "Sparkling drinks brand presenting tasting quests.", true, List.of(
                    new SeedProfile("radu.marin", "Radu Marin"), new SeedProfile("bianca.stan", "Bianca Stan"))));

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    /** The main dev player: leads the squad, starts with some XP and hype. */
    static final String MAIN_PLAYER = "alex.rivera";
    static final String SQUAD_NAME = "Valmax Squad";
    static final List<String> SQUAD_MEMBERS = List.of("maya.chen", "jordan.lee", "luca.rossi");
    private static final String SQUAD_CODE = "DEMO42";
    /** Gets a pending invite to the squad, to show the invites list on Profile. */
    static final String SQUAD_INVITEE = "sam.okafor";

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
        seedSquad();
        seedSquadInvite();
        seedOrganizations();
        seedMainPlayerProgress();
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

    /** The main player's XP and hype for Home's hero card. Only while they still have none. */
    static final int MAIN_PLAYER_XP = 2340;
    static final int MAIN_PLAYER_HYPE = 3;

    /**
     * XP for the other players, so both leaderboards have people on them. Only for players still at 0 XP, so it
     * happens once; it counts for the day it's seeded (today's board on a fresh database).
     */
    static final Map<String, Integer> LEADERBOARD_XP = Map.of(
            "maya.chen", 3120, "jordan.lee", 2890, "sam.okafor", 1750, "noor.haddad", 1420, "luca.rossi", 980,
            "kai.nakamura", 760, "zoe.martin", 540, "elena.petrescu", 310, "mihai.dobre", 150);

    private void seedLeaderboard() {
        LEADERBOARD_XP.forEach((username, amount) -> users.findByUsername(username)
                .filter(player -> player.getXp() == 0)
                .ifPresent(player -> xp.award(player, amount, Instant.now())));
    }

    private void seedMainPlayerProgress() {
        users.findByUsername(MAIN_PLAYER)
                .filter(player -> player.getXp() == 0)
                .ifPresent(player -> {
                    xp.award(player, MAIN_PLAYER_XP, Instant.now());
                    player.setHypeLevel(MAIN_PLAYER_HYPE);
                    log.info("Dev seed: gave @{} {} XP and hype {}", MAIN_PLAYER, MAIN_PLAYER_XP, MAIN_PLAYER_HYPE);
                });
    }

    /** Every account: the players, the admin and staff, and the organizations' members. */
    static List<SeedProfile> allProfiles() {
        return Stream.concat(Stream.concat(PLAYERS.stream(), STAFF.stream()),
                ORGANIZATIONS.stream().flatMap(organization -> organization.members().stream())).toList();
    }

    private void seedAccounts() {
        List<SeedProfile> missing = allProfiles().stream()
                .filter(profile -> !users.existsByEmail(profile.email()))
                .toList();
        if (missing.isEmpty()) {
            return;
        }
        // Same password for all, so hash it once (BCrypt is deliberately slow).
        String passwordHash = passwordEncoder.encode(DEV_PASSWORD);
        missing.forEach(profile -> {
            User user = new User(profile.email(), profile.username(), passwordHash, profile.displayName());
            user.setAdmin(profile.role() == UserRole.ADMIN);
            users.save(user);
        });
        log.info("Dev seed: created {} account(s) ({}, …), password {}",
                missing.size(), missing.get(0).email(), DEV_PASSWORD);
    }

    /**
     * Puts {@value #MAIN_PLAYER} in a 4-person squad (join code {@value #SQUAD_CODE}) so the Profile squad card
     * has something to show. Skipped if they're already in a squad or the code is taken; members already in
     * another squad are left out.
     */
    private void seedSquad() {
        User leader = users.findByUsername(MAIN_PLAYER).orElse(null);
        if (leader == null || squadMembers.existsByUserId(leader.getId()) || squads.existsByJoinCode(SQUAD_CODE)) {
            return;
        }
        Squad squad = new Squad(SQUAD_NAME, SQUAD_CODE, leader);
        SQUAD_MEMBERS.stream()
                .map(users::findByUsername)
                .flatMap(Optional::stream)
                .filter(user -> !squadMembers.existsByUserId(user.getId()))
                .forEach(squad::addMember);
        squads.save(squad);
        log.info("Dev seed: created squad '{}' (code {}) with {} members", SQUAD_NAME, SQUAD_CODE, squad.getMembers().size());
    }

    /** Invites {@value #SQUAD_INVITEE} to the squad (from its leader) unless they're in a squad or invited. */
    private void seedSquadInvite() {
        Squad squad = squads.findByJoinCode(SQUAD_CODE).orElse(null);
        User invitee = users.findByUsername(SQUAD_INVITEE).orElse(null);
        if (squad == null || invitee == null || squad.isFull()
                || squadMembers.existsByUserId(invitee.getId())
                || squadInvites.existsBySquadIdAndInviteeId(squad.getId(), invitee.getId())) {
            return;
        }
        squadInvites.save(new SquadInvite(squad, invitee, squad.getLeader()));
        log.info("Dev seed: invited @{} to '{}'", SQUAD_INVITEE, squad.getName());
    }

    /**
     * Creates each of {@link #ORGANIZATIONS} if missing and puts its members in it, unless they already belong to
     * an organization.
     */
    private void seedOrganizations() {
        for (SeedOrganization seed : ORGANIZATIONS) {
            Organization organization = organizations.findByName(seed.name()).orElseGet(() -> {
                Organization created = new Organization(seed.name());
                created.setDescription(seed.description());
                created.setSponsor(seed.sponsor());
                log.info("Dev seed: created organization '{}'", seed.name());
                return organizations.save(created);
            });
            seed.members().stream()
                    .map(member -> users.findByUsername(member.username()))
                    .flatMap(Optional::stream)
                    .filter(user -> user.getOrganization() == null)
                    .forEach(user -> {
                        user.setOrganization(organization);
                        log.info("Dev seed: added @{} to '{}'", user.getUsername(), seed.name());
                    });
        }
    }

    /**
     * A dev account, {@code <username>@<domain>}. {@code role} is {@code USER} or {@code ADMIN};
     * {@code ORGANIZATION_MEMBER} comes from the organization instead (see {@code User.setOrganization}).
     */
    record SeedProfile(String username, String displayName, String domain, UserRole role) {

        /** A player, {@code @example.com}. */
        SeedProfile(String username, String displayName) {
            this(username, displayName, PLAYER_DOMAIN, UserRole.USER);
        }

        String email() {
            return username + "@" + domain;
        }
    }

    /** An organization and its 2 members, whose emails use the organization's own domain ({@link #domain()}). */
    record SeedOrganization(String name, String description, boolean sponsor, List<SeedProfile> members) {

        SeedOrganization {
            String domain = domainOf(name);
            members = members.stream()
                    .map(member -> new SeedProfile(member.username(), member.displayName(), domain, UserRole.USER))
                    .toList();
        }

        /** {@code Valmax Festival} → {@code valmaxfestival.com}. */
        static String domainOf(String name) {
            return name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "") + ".com";
        }

        String domain() {
            return domainOf(name);
        }
    }
}
