/* Architecture-selected implementation of the wrapping i32 primitives.
   The C implementation remains the fallback for unsupported targets. */
#if defined(__x86_64__)
.text
.globl axolotl_fast_add_i32
.globl axolotl_fast_sub_i32
.globl axolotl_fast_mul_i32
#if defined(_WIN32)
axolotl_fast_add_i32:
    leal (%rcx,%rdx), %eax
    ret
axolotl_fast_sub_i32:
    movl %ecx, %eax
    subl %edx, %eax
    ret
axolotl_fast_mul_i32:
    movl %ecx, %eax
    imull %edx, %eax
    ret
#else
.type axolotl_fast_add_i32,@function
axolotl_fast_add_i32:
    leal (%rdi,%rsi), %eax
    ret
.type axolotl_fast_sub_i32,@function
axolotl_fast_sub_i32:
    movl %edi, %eax
    subl %esi, %eax
    ret
.type axolotl_fast_mul_i32,@function
axolotl_fast_mul_i32:
    movl %edi, %eax
    imull %esi, %eax
    ret
#endif
#elif defined(__i386__) && defined(_WIN32)
.text
.globl _axolotl_fast_add_i32
.globl _axolotl_fast_sub_i32
.globl _axolotl_fast_mul_i32
_axolotl_fast_add_i32:
    movl 4(%esp), %eax
    addl 8(%esp), %eax
    ret
_axolotl_fast_sub_i32:
    movl 4(%esp), %eax
    subl 8(%esp), %eax
    ret
_axolotl_fast_mul_i32:
    movl 4(%esp), %eax
    imull 8(%esp), %eax
    ret
#elif defined(__i386__)
.text
.globl axolotl_fast_add_i32
.globl axolotl_fast_sub_i32
.globl axolotl_fast_mul_i32
axolotl_fast_add_i32:
    movl 4(%esp), %eax
    addl 8(%esp), %eax
    ret
axolotl_fast_sub_i32:
    movl 4(%esp), %eax
    subl 8(%esp), %eax
    ret
axolotl_fast_mul_i32:
    movl 4(%esp), %eax
    imull 8(%esp), %eax
    ret
#elif defined(__aarch64__)
.text
.globl axolotl_fast_add_i32
.globl axolotl_fast_sub_i32
.globl axolotl_fast_mul_i32
.type axolotl_fast_add_i32,%function
axolotl_fast_add_i32:
    add w0, w0, w1
    ret
.type axolotl_fast_sub_i32,%function
axolotl_fast_sub_i32:
    sub w0, w0, w1
    ret
.type axolotl_fast_mul_i32,%function
axolotl_fast_mul_i32:
    mul w0, w0, w1
    ret
#elif defined(__arm__)
.syntax unified
.text
.globl axolotl_fast_add_i32
.globl axolotl_fast_sub_i32
.globl axolotl_fast_mul_i32
.type axolotl_fast_add_i32,%function
axolotl_fast_add_i32:
    add r0, r0, r1
    bx lr
.type axolotl_fast_sub_i32,%function
axolotl_fast_sub_i32:
    sub r0, r0, r1
    bx lr
.type axolotl_fast_mul_i32,%function
axolotl_fast_mul_i32:
    mul r0, r0, r1
    bx lr
#endif
