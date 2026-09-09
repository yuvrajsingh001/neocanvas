plugins {

    id("com.android.application")

    id("org.jetbrains.kotlin.android")

}



android {

    namespace = "com.frameapp.kiosk"

    compileSdk = 34



    defaultConfig {

        applicationId = "com.frameapp.kiosk"

        minSdk = 23

        targetSdk = 34

        versionCode = 1

        versionName = "0.1.0"



        // Free / store default: local Wi‑Fi only. Dogfood debug keeps cloud poll.

        buildConfigField("boolean", "CLOUD_SYNC_ENABLED", "false")

        buildConfigField("String", "DEFAULT_API_BASE", "\"\"")

        buildConfigField(

            "String",

            "OTA_MANIFEST_URL",

            "\"https://art.neocanvas.com/ota/manifest.json\"",

        )

        buildConfigField(

            "String",

            "DOWNLOAD_URL_HOSTS",

            "\"art.neocanvas.com,ota.neocanvas.com\"",

        )

    }



    buildTypes {

        debug {

            // Local-first even on debug; enable cloud sync in Settings when dogfooding relay.

            buildConfigField("boolean", "CLOUD_SYNC_ENABLED", "false")

            buildConfigField("String", "DEFAULT_API_BASE", "\"\"")

            buildConfigField("String", "OTA_MANIFEST_URL", "\"\"")

        }

        release {

            isMinifyEnabled = false

            proguardFiles(

                getDefaultProguardFile("proguard-android-optimize.txt"),

                "proguard-rules.pro"

            )

            buildConfigField("boolean", "CLOUD_SYNC_ENABLED", "false")

            buildConfigField("String", "DEFAULT_API_BASE", "\"\"")

        }

    }



    compileOptions {

        sourceCompatibility = JavaVersion.VERSION_17

        targetCompatibility = JavaVersion.VERSION_17

    }

    kotlinOptions {

        jvmTarget = "17"

    }

    buildFeatures {

        viewBinding = true

        buildConfig = true

    }

}



dependencies {

    implementation("androidx.core:core-ktx:1.13.1")

    implementation("androidx.appcompat:appcompat:1.7.0")

    implementation("com.google.android.material:material:1.12.0")

    implementation("androidx.drawerlayout:drawerlayout:1.2.0")

    implementation("androidx.constraintlayout:constraintlayout:2.1.4")

    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.6")

    implementation("androidx.activity:activity-ktx:1.9.2")

    implementation("androidx.recyclerview:recyclerview:1.3.2")

    implementation("androidx.media3:media3-exoplayer:1.4.1")

    implementation("androidx.media3:media3-ui:1.4.1")

    implementation("com.squareup.okhttp3:okhttp:4.12.0")

    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    implementation("com.google.code.gson:gson:2.11.0")



    val ktor = "2.3.12"

    implementation("io.ktor:ktor-server-core:$ktor")

    implementation("io.ktor:ktor-server-cio:$ktor")

}

