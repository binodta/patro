# The widget's keep rules, appended to android/app/proguard-rules.pro by
# plugins/withPatroWidget.js.
# Glance schedules its updates with WorkManager, which opens its Room database
# by reflection. R8 in release builds would remove the generated class, and the
# app would crash at start ("Failed to create an instance of WorkDatabase").
-keep class androidx.work.impl.WorkDatabase_Impl { <init>(...); }
-keep class * extends androidx.room.RoomDatabase { <init>(...); }
