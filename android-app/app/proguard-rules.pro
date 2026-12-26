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

# JGit includes optional desktop-JVM integrations. Android does not provide
# ProcessHandle, JMX, Java GSS/Kerberos, or the Java management APIs.
# These paths are not used by TRG Studio's Android Git UI.
-dontwarn java.**
-dontwarn javax.**
-dontwarn org.ietf.**
-dontwarn org.eclipse.jgit.util.Monitoring
-dontwarn org.eclipse.jgit.internal.storage.file.GC$PidLock
