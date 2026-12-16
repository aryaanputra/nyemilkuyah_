package com.nyemilkuyah.desktop;

import javax.imageio.ImageIO;
import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

public class NyemilkuyAhDesktop {
    private static final String APP_NAME = "NyemilkuyAh";
    private static final String DEFAULT_FRONTEND_URL = "http://localhost:3000";
    private static final String BACKEND_HEALTH_URL = "http://127.0.0.1:8000/health";
    private static final String PRODUCTS_URL = "http://127.0.0.1:8000/api/products";

    private final Path projectRoot;
    private final JTextArea logArea = new JTextArea();
    private final JLabel statusLabel = new JLabel("Siap dijalankan");
    private final JButton startButton = new JButton("Start Server");
    private final JButton stopButton = new JButton("Stop Server");
    private final JButton openButton = new JButton("Buka Aplikasi");
    private final JButton copyButton = new JButton("Copy URL");

    private Process mongoProcess;
    private Process backendProcess;
    private Process frontendProcess;
    private final AtomicBoolean shuttingDown = new AtomicBoolean(false);

    public NyemilkuyAhDesktop(Path projectRoot) {
        this.projectRoot = projectRoot.toAbsolutePath().normalize();
    }

    public static void main(String[] args) {
        Path root = resolveProjectRoot(args);
        SwingUtilities.invokeLater(() -> {
            try {
                UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
            } catch (Exception ignored) {
            }
            NyemilkuyAhDesktop app = new NyemilkuyAhDesktop(root);
            app.show();
        });
    }

    private static Path resolveProjectRoot(String[] args) {
        if (args != null && args.length > 0 && args[0] != null && !args[0].isBlank()) {
            return Paths.get(args[0]);
        }
        String env = System.getenv("NYEMIL_PROJECT_ROOT");
        if (env != null && !env.isBlank()) {
            return Paths.get(env);
        }
        // When run from desktop-java/dist or desktop-java, prefer the parent project.
        Path cwd = Paths.get("").toAbsolutePath().normalize();
        if (Files.exists(cwd.resolve("backend/server.py"))) return cwd;
        Path parent = cwd.getParent();
        if (parent != null && Files.exists(parent.resolve("backend/server.py"))) return parent;
        if (cwd.getFileName() != null && cwd.getFileName().toString().equals("desktop-java")
                && parent != null && Files.exists(parent.resolve("backend/server.py"))) {
            return parent;
        }
        // Fallback for double-clicked .app bundle (cwd is often "/").
        Path known = Paths.get("/Users/macbookpro/Downloads/E-Commerce/nyemilkuyah");
        if (Files.exists(known.resolve("backend/server.py"))) return known;
        // Last resort: ask user by returning cwd; UI will show warning.
        return cwd;
    }

    private void show() {
        JFrame frame = new JFrame(APP_NAME + " Desktop");
        frame.setDefaultCloseOperation(WindowConstants.DO_NOTHING_ON_CLOSE);
        frame.setMinimumSize(new Dimension(980, 680));
        frame.setLocationByPlatform(true);

        JPanel root = new JPanel(new BorderLayout(16, 16));
        root.setBorder(new EmptyBorder(18, 18, 18, 18));
        root.setBackground(new Color(251, 247, 242));

        JPanel header = new JPanel(new BorderLayout(12, 12));
        header.setOpaque(false);

        JPanel titleBox = new JPanel();
        titleBox.setOpaque(false);
        titleBox.setLayout(new BoxLayout(titleBox, BoxLayout.Y_AXIS));
        JLabel title = new JLabel("NyemilkuyAh");
        title.setFont(new Font("SansSerif", Font.BOLD, 30));
        title.setForeground(new Color(37, 28, 23));
        JLabel subtitle = new JLabel("Aplikasi desktop (Java) untuk menjalankan project NyemilkuyAh");
        subtitle.setFont(new Font("SansSerif", Font.PLAIN, 14));
        subtitle.setForeground(new Color(98, 84, 74));
        titleBox.add(title);
        titleBox.add(Box.createVerticalStrut(4));
        titleBox.add(subtitle);

        statusLabel.setFont(new Font("SansSerif", Font.BOLD, 13));
        statusLabel.setForeground(new Color(90, 70, 52));
        titleBox.add(Box.createVerticalStrut(8));
        titleBox.add(statusLabel);

        header.add(titleBox, BorderLayout.CENTER);

        JPanel buttons = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
        buttons.setOpaque(false);
        stylePrimary(startButton);
        styleSecondary(stopButton);
        styleSecondary(openButton);
        styleSecondary(copyButton);
        stopButton.setEnabled(false);
        openButton.setEnabled(false);
        buttons.add(startButton);
        buttons.add(stopButton);
        buttons.add(openButton);
        buttons.add(copyButton);
        header.add(buttons, BorderLayout.EAST);

        root.add(header, BorderLayout.NORTH);

        JPanel center = new JPanel(new BorderLayout(12, 12));
        center.setOpaque(false);

        JPanel info = new JPanel(new GridLayout(0, 1, 6, 6));
        info.setOpaque(false);
        info.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createLineBorder(new Color(228, 214, 198)),
                new EmptyBorder(12, 12, 12, 12)
        ));
        info.add(infoRow("Project", projectRoot.toString()));
        info.add(infoRow("Frontend", DEFAULT_FRONTEND_URL));
        info.add(infoRow("Backend", "http://127.0.0.1:8000"));
        info.add(infoRow("Database", "MongoDB local (port 27017)"));
        info.add(infoRow("Catatan", "Tombol Start menjalankan MongoDB, backend FastAPI, dan frontend React dari project ini."));
        center.add(info, BorderLayout.NORTH);

        logArea.setEditable(false);
        logArea.setLineWrap(true);
        logArea.setWrapStyleWord(true);
        logArea.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 12));
        logArea.setBackground(new Color(255, 252, 248));
        logArea.setForeground(new Color(46, 38, 32));
        JScrollPane scroll = new JScrollPane(logArea);
        scroll.setBorder(BorderFactory.createTitledBorder("Log"));
        center.add(scroll, BorderLayout.CENTER);

        root.add(center, BorderLayout.CENTER);

        JLabel footer = new JLabel("Dibuat dengan Java " + System.getProperty("java.version") + " • NyemilkuyAh");
        footer.setForeground(new Color(110, 96, 84));
        root.add(footer, BorderLayout.SOUTH);

        frame.setContentPane(root);

        startButton.addActionListener(e -> startAll());
        stopButton.addActionListener(e -> stopAllAsync(true));
        openButton.addActionListener(e -> openApp());
        copyButton.addActionListener(e -> copyUrl());

        frame.addWindowListener(new WindowAdapter() {
            @Override
            public void windowClosing(WindowEvent e) {
                int choice = JOptionPane.showConfirmDialog(frame,
                        "Hentikan server dan tutup aplikasi desktop?",
                        "Tutup NyemilkuyAh Desktop",
                        JOptionPane.YES_NO_OPTION);
                if (choice == JOptionPane.YES_OPTION) {
                    stopAllAsync(false);
                    frame.dispose();
                    System.exit(0);
                }
            }
        });

        log("Project root: " + projectRoot);
        log("Java: " + System.getProperty("java.version") + " (" + System.getProperty("java.home") + ")");
        validateProject();
        frame.setVisible(true);
    }
    private JPanel infoRow(String label, String value) {
        JPanel row = new JPanel(new BorderLayout(10, 0));
        row.setOpaque(false);
        JLabel l = new JLabel(label);
        l.setFont(new Font("SansSerif", Font.BOLD, 12));
        l.setForeground(new Color(72, 58, 48));
        JLabel v = new JLabel(value);
        v.setFont(new Font("SansSerif", Font.PLAIN, 12));
        v.setForeground(new Color(54, 46, 41));
        row.add(l, BorderLayout.WEST);
        row.add(v, BorderLayout.CENTER);
        return row;
    }

    private void stylePrimary(JButton b) {
        b.setBackground(new Color(196, 90, 17));
        b.setForeground(Color.WHITE);
        b.setFocusPainted(false);
        b.setBorder(new EmptyBorder(10, 16, 10, 16));
    }

    private void styleSecondary(JButton b) {
        b.setBackground(new Color(245, 236, 225));
        b.setForeground(new Color(60, 44, 34));
        b.setFocusPainted(false);
        b.setBorder(new EmptyBorder(10, 16, 10, 16));
    }

    private void validateProject() {
        List<String> missing = new ArrayList<>();
        if (!Files.exists(projectRoot.resolve("backend/server.py"))) missing.add("backend/server.py");
        if (!Files.exists(projectRoot.resolve("frontend/package.json"))) missing.add("frontend/package.json");
        if (missing.isEmpty()) {
            log("Struktur project terdeteksi.");
        } else {
            log("PERINGATAN: file tidak ditemukan: " + String.join(", ", missing));
            log("Jika menjalankan dari folder lain, jalankan dengan argumen path project.");
            status("Project tidak lengkap / path salah", new Color(150, 50, 40));
        }
    }

    private void startAll() {
        startButton.setEnabled(false);
        status("Menjalankan server...", new Color(120, 80, 20));
        new Thread(() -> {
            try {
                ensureMongo();
                ensureBackend();
                ensureFrontend();
                waitForHttp(BACKEND_HEALTH_URL, 60_000);
                waitForHttp(DEFAULT_FRONTEND_URL, 120_000);
                boolean productsOk = httpOk(PRODUCTS_URL);
                SwingUtilities.invokeLater(() -> {
                    stopButton.setEnabled(true);
                    openButton.setEnabled(true);
                    status(productsOk ? "Semua server jalan (siap dipakai)" : "Server jalan, tapi API produk belum merespons",
                            productsOk ? new Color(30, 120, 60) : new Color(150, 100, 20));
                });
                log(productsOk ? "Semua server siap." : "Server jalan, cek log backend jika produk kosong/error.");
            } catch (Exception ex) {
                log("GAGAL start: " + ex.getMessage());
                SwingUtilities.invokeLater(() -> {
                    startButton.setEnabled(true);
                    stopButton.setEnabled(true);
                    status("Gagal start (lihat log)", new Color(160, 45, 35));
                });
            }
        }, "nyemil-start").start();
    }

    private void ensureMongo() throws Exception {
        if (httpPortOpen(27017)) {
            log("MongoDB sudah berjalan di port 27017.");
            return;
        }
        Path mongod = findMongo();
        if (mongod == null) {
            log("mongod tidak ditemukan. Backend mungkin gagal jika MongoDB belum aktif.");
            return;
        }
        Path dataDir = Files.exists(projectRoot.resolve("../..").resolve("data/db"))
                ? projectRoot.resolve("../..").resolve("data/db").normalize()
                : null;
        // Prefer existing ~/data/db when it contains WiredTiger, else project .data/db.
        Path homeDb = Paths.get(System.getProperty("user.home"), "data", "db");
        Path projectDb = projectRoot.resolve(".data/db");
        Path dbPath = Files.exists(homeDb.resolve("WiredTiger")) ? homeDb : projectDb;
        Files.createDirectories(dbPath);
        Path logDir = projectRoot.resolve(".data/log");
        Files.createDirectories(logDir);
        Path logFile = logDir.resolve("mongod.log");

        List<String> cmd = List.of(
                mongod.toString(),
                "--dbpath", dbPath.toString(),
                "--logpath", logFile.toString(),
                "--bind_ip", "127.0.0.1",
                "--port", "27017"
        );
        log("Menjalankan MongoDB: " + String.join(" ", cmd));
        mongoProcess = startProcess(cmd, projectRoot, "mongo");
        waitForPort(27017, 30_000);
        log("MongoDB aktif (db: " + dbPath + ")");
    }

    private Path findMongo() {
        Path bundled = projectRoot.resolve(".tools/mongodb/bin/mongod");
        if (Files.isExecutable(bundled)) return bundled;
        String[] candidates = {"/usr/local/bin/mongod", "/opt/homebrew/bin/mongod"};
        for (String c : candidates) {
            Path p = Paths.get(c);
            if (Files.isExecutable(p)) return p;
        }
        Path which = findOnPath("mongod");
        return which;
    }

    private void ensureBackend() throws Exception {
        if (httpOk(BACKEND_HEALTH_URL)) {
            log("Backend sudah berjalan.");
            return;
        }
        Path python = resolveBackendPython();
        if (python == null) {
            throw new IllegalStateException("Python backend tidak ditemukan (.venv). Buka project di VS Code dan jalankan setup backend dulu.");
        }
        List<String> cmd = List.of(
                python.toString(), "-m", "uvicorn", "server:app",
                "--host", "127.0.0.1", "--port", "8000"
        );
        log("Menjalankan backend: " + String.join(" ", cmd));
        backendProcess = startProcess(cmd, projectRoot.resolve("backend"), "backend");
    }

    private Path resolveBackendPython() {
        String[] names = {"python3.9", "python3", "python"};
        for (String name : names) {
            Path p = projectRoot.resolve("backend/.venv/bin").resolve(name);
            if (Files.isExecutable(p)) return p;
        }
        Path p = projectRoot.resolve(".venv/bin/python3.9");
        if (Files.isExecutable(p)) return p;
        return null;
    }

    private void ensureFrontend() throws Exception {
        if (httpOk(DEFAULT_FRONTEND_URL)) {
            log("Frontend sudah berjalan.");
            return;
        }
        String npm = findNpm();
        if (npm == null) {
            throw new IllegalStateException("npm tidak ditemukan. Install Node.js/npm dulu.");
        }
        List<String> cmd = List.of(npm, "start");
        log("Menjalankan frontend: " + String.join(" ", cmd));
        ProcessBuilder pb = new ProcessBuilder(cmd);
        pb.directory(projectRoot.resolve("frontend").toFile());
        pb.redirectErrorStream(true);
        pb.environment().put("BROWSER", "none");
        pb.environment().put("PORT", "3000");
        frontendProcess = pb.start();
        pipeOutput(frontendProcess, "frontend");
    }
    private String findNpm() {
        Path p = findOnPath("npm");
        if (p != null) return p.toString();
        String[] candidates = {"/usr/local/bin/npm", "/opt/homebrew/bin/npm"};
        for (String c : candidates) if (Files.isExecutable(Paths.get(c))) return c;
        return null;
    }

    private Path findOnPath(String tool) {
        String path = System.getenv("PATH");
        if (path == null) return null;
        for (String part : path.split(File.pathSeparator)) {
            Path p = Paths.get(part, tool);
            if (Files.isExecutable(p)) return p;
        }
        return null;
    }

    private Process startProcess(List<String> cmd, Path dir, String name) throws IOException {
        ProcessBuilder pb = new ProcessBuilder(cmd);
        pb.directory(dir.toFile());
        pb.redirectErrorStream(true);
        Process p = pb.start();
        pipeOutput(p, name);
        return p;
    }

    private void pipeOutput(Process process, String name) {
        Thread t = new Thread(() -> {
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    String msg = "[" + name + "] " + line;
                    log(msg);
                }
            } catch (IOException ignored) {
            } finally {
                if (!shuttingDown.get()) {
                    log("[" + name + "] proses keluar.");
                }
            }
        }, "log-" + name);
        t.setDaemon(true);
        t.start();
    }

    private void waitForHttp(String url, long timeoutMs) throws Exception {
        long end = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < end) {
            if (httpOk(url)) {
                log("Siap: " + url);
                return;
            }
            Thread.sleep(1000);
        }
        throw new IllegalStateException("Timeout menunggu: " + url);
    }

    private boolean httpOk(String urlStr) {
        try {
            URL url = URI.create(urlStr).toURL();
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(1500);
            conn.setReadTimeout(1500);
            conn.setRequestMethod("GET");
            int code = conn.getResponseCode();
            return code >= 200 && code < 500 && code != 404; // 401/405 still means server is up
        } catch (Exception e) {
            return false;
        }
    }

    private boolean httpPortOpen(int port) {
        try (java.net.Socket s = new java.net.Socket()) {
            s.connect(new java.net.InetSocketAddress("127.0.0.1", port), 700);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void waitForPort(int port, long timeoutMs) throws Exception {
        long end = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < end) {
            if (httpPortOpen(port)) return;
            Thread.sleep(500);
        }
        throw new IllegalStateException("Timeout menunggu port " + port);
    }

    private void stopAllAsync(boolean reenableStart) {
        stopButton.setEnabled(false);
        status("Menghentikan server...", new Color(120, 80, 20));
        new Thread(() -> {
            shuttingDown.set(true);
            stopProcess(frontendProcess, "frontend");
            stopProcess(backendProcess, "backend");
            stopProcess(mongoProcess, "mongo");
            // Fallback for processes started outside this app instance.
            runIgnore("pkill", "-f", "uvicorn server:app");
            runIgnore("pkill", "-f", "craco start");
            runIgnore("pkill", "-f", "react-scripts start");
            runIgnore("pkill", "-x", "mongod");
            frontendProcess = null;
            backendProcess = null;
            mongoProcess = null;
            shuttingDown.set(false);
            SwingUtilities.invokeLater(() -> {
                status("Server dihentikan", new Color(90, 70, 52));
                if (reenableStart) startButton.setEnabled(true);
                openButton.setEnabled(httpOk(DEFAULT_FRONTEND_URL));
            });
            log("Stop selesai.");
        }, "nyemil-stop").start();
    }

    private void stopProcess(Process p, String name) {
        if (p == null) return;
        log("Menghentikan " + name + "...");
        p.destroy();
        try {
            if (!p.waitFor(5, java.util.concurrent.TimeUnit.SECONDS)) {
                p.destroyForcibly();
                p.waitFor(3, java.util.concurrent.TimeUnit.SECONDS);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            p.destroyForcibly();
        }
    }

    private void runIgnore(String... cmd) {
        try {
            new ProcessBuilder(cmd).redirectErrorStream(true).start().waitFor(3, java.util.concurrent.TimeUnit.SECONDS);
        } catch (Exception ignored) {
        }
    }

    private void openApp() {
        try {
            if (!httpOk(DEFAULT_FRONTEND_URL)) {
                JOptionPane.showMessageDialog(null,
                        "Frontend belum siap di " + DEFAULT_FRONTEND_URL + "\nJalankan Start Server dulu.",
                        APP_NAME,
                        JOptionPane.WARNING_MESSAGE);
                return;
            }
            if (Desktop.isDesktopSupported()) {
                Desktop.getDesktop().browse(URI.create(DEFAULT_FRONTEND_URL));
                log("Membuka browser: " + DEFAULT_FRONTEND_URL);
            } else {
                runIgnore("open", DEFAULT_FRONTEND_URL);
            }
        } catch (Exception ex) {
            log("Gagal membuka browser: " + ex.getMessage());
            JOptionPane.showMessageDialog(null, "Gagal membuka browser: " + ex.getMessage());
        }
    }

    private void copyUrl() {
        try {
            Toolkit.getDefaultToolkit().getSystemClipboard()
                    .setContents(new java.awt.datatransfer.StringSelection(DEFAULT_FRONTEND_URL), null);
            log("URL disalin: " + DEFAULT_FRONTEND_URL);
            status("URL disalin ke clipboard", new Color(30, 120, 60));
        } catch (Exception ex) {
            log("Gagal menyalin URL: " + ex.getMessage());
        }
    }

    private void status(String text, Color color) {
        statusLabel.setText(text);
        statusLabel.setForeground(color);
    }

    private void log(String message) {
        String ts = LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss"));
        String line = "[" + ts + "] " + message;
        System.out.println(line);
        SwingUtilities.invokeLater(() -> {
            logArea.append(line + "\n");
            logArea.setCaretPosition(logArea.getDocument().getLength());
        });
    }
}
