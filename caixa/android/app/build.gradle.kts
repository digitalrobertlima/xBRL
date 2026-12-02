import com.android.build.api.dsl.ApplicationExtension

plugins { id("com.android.application") }

// Versão do app = a mesma do site (caixa/version.js).
// Desde que o app passou a sair do repositório xBRL (decisão do dono, 02/12/2026), a versão recomeça em
// v0.0.1 (app novo, app.brls.caixa); o número interno segue acima dos antigos (o último do price-monitoring foi v50.4 → 5040):
// vA.B.C → 100000 + A×10000 + B×100 + C (v0.0.1 → 100001).
val verText = rootProject.file("../version.js").readText()
val vname = Regex("RDESK_VERSION = '(v[0-9.]+)'").find(verText)!!.groupValues[1]
val vparts = vname.removePrefix("v").split(".").map { it.toInt() }
require(vparts.size == 3) { "versão precisa ser vA.B.C (ex.: v0.0.1)" }
val vcode = 100000 + vparts[0] * 10000 + vparts[1] * 100 + vparts[2]
val ks = rootProject.file("keystore.jks")
// Dois APKs a partir do mesmo código (decisão do dono, 26/11/2026):
//   tor    (padrão) — tudo sai pelo Tor, app.brls.caixa
//   direto          — rede direta do celular, muito mais rápido, app.brls.caixa.direto (instala ao lado do outro)
// Desde a v0.0.1 (02/12/2026) o app é assinado com a chave criada pelo dono, e por isso tem um nome novo
// (app.brls.caixa): o Android não deixa uma chave nova instalar por cima do app antigo (app.rdesk.cofre).
// Os dois convivem no celular; o novo restaura com as mesmas palavras.
// gradle assembleRelease -Prdesk.modo=direto   (ou RDESK_MODO=direto)
val modo = (findProperty("rdesk.modo") as String?) ?: System.getenv("RDESK_MODO") ?: "tor"
require(modo == "tor" || modo == "direto") { "rdesk.modo precisa ser tor ou direto" }
val direto = modo == "direto"

configure<ApplicationExtension> {
    namespace = "app.rdesk.cofre"
    compileSdk {
        version = release(37) {
            minorApiLevel = 2
        }
    }

    defaultConfig {
        applicationId = if (direto) "app.brls.caixa.direto" else "app.brls.caixa"
        buildConfigField("boolean", "TOR", if (direto) "false" else "true")
        resValue("string", "app_nome", if (direto) "Caixa Forte Direto" else "Caixa Forte")
        minSdk = 24
        targetSdk = 35
        versionCode = vcode
        versionName = vname
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    signingConfigs {
        create("projeto") {
            if (ks.exists()) {
                storeFile = ks
                storePassword = System.getenv("ANDROID_KEYSTORE_PASS")
                keyAlias = System.getenv("ANDROID_KEY_ALIAS")
                keyPassword = System.getenv("ANDROID_KEYSTORE_PASS")
            }
        }
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            // RDESK_SEM_ASSINATURA=1: APK sem assinatura, para conferir que o build é reproduzível
            signingConfig = when {
                System.getenv("RDESK_SEM_ASSINATURA") == "1" -> null
                ks.exists() -> signingConfigs.getByName("projeto")
                else -> signingConfigs.getByName("debug")
            }
        }
    }
    testBuildType = "release"

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures { buildConfig = true; resValues = true }
    // Um APK por tipo de processador (bem menor) + um universal que roda em qualquer celular
    splits {
        abi {
            isEnable = true
            reset()
            include("arm64-v8a", "armeabi-v7a", "x86_64")
            isUniversalApk = true
        }
    }
    // Bibliotecas nativas compactadas dentro do APK: download bem menor
    packaging {
        jniLibs { useLegacyPackaging = true }
    }
    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }
}

dependencies {
    implementation("info.guardianproject:tor-android:0.4.9.17")
    implementation("androidx.localbroadcastmanager:localbroadcastmanager:1.1.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.core:core:1.13.1")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.netzarchitekten:IPtProxy:5.9.0")
    implementation("org.bitcoindevkit:bdk-android:3.1.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test:core:1.6.1")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
}
