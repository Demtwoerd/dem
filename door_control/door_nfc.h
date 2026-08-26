#ifndef DOOR_NFC_H
#define DOOR_NFC_H

/* NFC I2C 配置 */
#define NFC_I2C_IDX         0
#define NFC_I2C_ADDR        0xAE
#define NFC_I2C_BAUDRATE    400000

/* NFC 寄存器 */
#define MAIN_IRQ_REG        0xFFF7
#define FIFO_IRQ_REG        0xFFF8
#define AUX_IRQ_REG         0xFFF9
#define FIFO_FLUSH_REG      0xFFF1
#define FIFO_WORDCNT_REG    0xFFF2
#define FM327_FIFO          0xFFF0

/* 中断标志 */
#define MAIN_IRQ_RX_START   0x20
#define MAIN_IRQ_RX_DONE    0x10
#define MAIN_IRQ_FIFO       0x02
#define MAIN_IRQ_AUX        0x01
#define FIFO_IRQ_WL         0x08

/* 函数 */
void nfc_init(void);
int  nfc_detect_card(void);

#endif
