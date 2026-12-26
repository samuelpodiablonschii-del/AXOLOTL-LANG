# JNI resolves these methods by their exact Java names.
-keep,allowoptimization class com.trg.studio.MainActivity {
    native <methods>;
    public java.lang.String queryTrgAndroid(java.lang.String);
    public void onTrgStudioAction(java.lang.String);
    public void onTrgAudio(short[], boolean);
    public java.lang.String requestTrgInput(java.lang.String);
}
# Keep the manifest-instantiated Activity name stable.
-keepnames class com.trg.studio.MainActivity
# Preserve annotations and generic signatures used by Android and SDK APIs.
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# JGit has optional desktop-JVM integrations that Android does not ship.
-dontwarn java.lang.ProcessHandle
-dontwarn java.lang.management.**
-dontwarn javax.management.**
-dontwarn org.ietf.jgss.**
